/**
 * Offline unit tests for the planner-post CRUD + promote/demote query
 * functions (the pure logic + addPlannerPost are covered in plannerPosts.test.ts).
 *
 * Uses a per-table chainable builder map so promote/demote — which touch two
 * tables — can assert calls on each table independently and simulate failures
 * for the compensating-delete branches.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

type Terminal = { data: unknown; error: unknown };

const { tables, from, makeBuilder } = vi.hoisted(() => {
  function makeBuilder() {
    const terminal: Terminal = { data: null, error: null };
    const builder: Record<string, ReturnType<typeof vi.fn>> = {};
    for (const m of ['select', 'insert', 'update', 'delete', 'eq', 'order', 'single']) {
      builder[m] = vi.fn(() => builder);
    }
    (builder as Record<string, unknown>).then = (
      resolve: (v: unknown) => unknown
    ) => resolve(terminal);
    return { builder, terminal };
  }
  const tables: Record<string, ReturnType<typeof makeBuilder>> = {};
  const from = vi.fn((name: string) => {
    tables[name] ??= makeBuilder();
    return tables[name].builder;
  });
  return { tables, from, makeBuilder };
});

vi.mock('@/lib/supabase', () => ({ supabase: { from } }));

import {
  listPlannerPosts,
  updatePlannerPost,
  deletePlannerPost,
  promoteIdeaToPost,
  demotePostToIdea,
} from './plannerPosts';
import type { Idea } from './ideas';
import type { PlannerPost } from './plannerPosts';

beforeEach(() => {
  vi.clearAllMocks();
  for (const k of Object.keys(tables)) delete tables[k];
});

function t(name: string) {
  tables[name] ??= makeBuilder();
  return tables[name];
}

describe('listPlannerPosts', () => {
  it('lists workspace posts ordered by post_date', async () => {
    t('planner_posts').terminal.data = [{ id: 'po1' }];
    const rows = await listPlannerPosts('ws-1');
    const b = t('planner_posts').builder;
    expect(from).toHaveBeenCalledWith('planner_posts');
    expect(b.eq).toHaveBeenCalledWith('workspace_id', 'ws-1');
    expect(b.order).toHaveBeenCalledWith('post_date', { ascending: true });
    expect(rows).toEqual([{ id: 'po1' }]);
  });

  it('returns [] when null and throws on error', async () => {
    expect(await listPlannerPosts('ws-1')).toEqual([]);
    t('planner_posts').terminal.error = new Error('boom');
    await expect(listPlannerPosts('ws-1')).rejects.toThrow('boom');
  });
});

describe('updatePlannerPost', () => {
  it('patches and re-derives post_month on date change', async () => {
    t('planner_posts').terminal.data = { id: 'po1' };
    await updatePlannerPost('po1', { post_date: '2026-07-04' });
    const b = t('planner_posts').builder;
    expect(b.update).toHaveBeenCalledWith({
      post_date: '2026-07-04',
      post_month: 'July',
    });
    expect(b.eq).toHaveBeenCalledWith('id', 'po1');
  });

  it('throws on error', async () => {
    t('planner_posts').terminal.error = new Error('upd');
    await expect(updatePlannerPost('po1', { theme: 'X' })).rejects.toThrow('upd');
  });
});

describe('deletePlannerPost', () => {
  it('deletes by id', async () => {
    await deletePlannerPost('po1');
    const b = t('planner_posts').builder;
    expect(b.delete).toHaveBeenCalled();
    expect(b.eq).toHaveBeenCalledWith('id', 'po1');
  });

  it('throws on error', async () => {
    t('planner_posts').terminal.error = new Error('del');
    await expect(deletePlannerPost('po1')).rejects.toThrow('del');
  });
});

const idea: Idea = {
  id: 'i1',
  workspace_id: 'ws-1',
  platform_id: null,
  theme: 'Theme',
  reference_url: 'u',
  notes: 'n',
  created_at: '2026-01-01',
} as Idea;

describe('promoteIdeaToPost', () => {
  it('inserts the post (resolving "Multiple") then deletes the idea', async () => {
    t('planner_posts').terminal.data = { id: 'po1' };
    t('ideas').terminal.error = null;
    const post = await promoteIdeaToPost('ws-1', idea, [{ id: 'p1' }], {
      post_date: '2026-03-14',
      status: 'Planned',
      goal: 'Awareness',
    });
    expect(t('planner_posts').builder.insert).toHaveBeenCalledWith(
      expect.objectContaining({ platform_id: 'p1', post_month: 'March', theme: 'Theme' })
    );
    expect(t('ideas').builder.delete).toHaveBeenCalled();
    expect(t('ideas').builder.eq).toHaveBeenCalledWith('id', 'i1');
    expect(post).toEqual({ id: 'po1' });
  });

  it('compensates (deletes the inserted post) and re-throws when idea delete fails', async () => {
    t('planner_posts').terminal.data = { id: 'po1' };
    t('ideas').terminal.error = new Error('delete-failed');
    await expect(
      promoteIdeaToPost('ws-1', idea, [{ id: 'p1' }], { post_date: '2026-03-14' })
    ).rejects.toThrow('delete-failed');
    // Compensating delete on planner_posts by the inserted post id.
    expect(t('planner_posts').builder.delete).toHaveBeenCalled();
    expect(t('planner_posts').builder.eq).toHaveBeenCalledWith('id', 'po1');
  });
});

const post: PlannerPost = {
  id: 'po1',
  workspace_id: 'ws-1',
  platform_id: 'p1',
  theme: 'Theme',
  reference_url: 'u',
  notes: 'n',
} as PlannerPost;

describe('demotePostToIdea', () => {
  it('inserts the idea then deletes the post', async () => {
    t('ideas').terminal.data = { id: 'i9' };
    t('planner_posts').terminal.error = null;
    const result = await demotePostToIdea('ws-1', post);
    expect(t('ideas').builder.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        workspace_id: 'ws-1',
        platform_id: 'p1',
        theme: 'Theme',
      })
    );
    expect(t('planner_posts').builder.delete).toHaveBeenCalled();
    expect(t('planner_posts').builder.eq).toHaveBeenCalledWith('id', 'po1');
    expect(result).toEqual({ id: 'i9' });
  });

  it('throws immediately when the idea insert fails', async () => {
    t('ideas').terminal.error = new Error('insert-failed');
    await expect(demotePostToIdea('ws-1', post)).rejects.toThrow('insert-failed');
  });

  it('compensates (deletes the inserted idea) and re-throws when post delete fails', async () => {
    t('ideas').terminal.data = { id: 'i9' };
    t('planner_posts').terminal.error = new Error('post-delete-failed');
    await expect(demotePostToIdea('ws-1', post)).rejects.toThrow('post-delete-failed');
    expect(t('ideas').builder.delete).toHaveBeenCalled();
    expect(t('ideas').builder.eq).toHaveBeenCalledWith('id', 'i9');
  });
});
