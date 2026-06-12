/**
 * Offline unit tests for the useKanbanDrop WIRING hook (the PURE resolveDrop +
 * promotionDate are covered in useKanbanDrop.test.ts). Mocks the data mutation
 * hooks and useToast, then drives the returned onDragEnd handler with synthetic
 * DragEndEvent-like objects for each transition.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { DragEndEvent } from '@dnd-kit/core';

const { promoteMutate, demoteMutate, updateMutate, showToast } = vi.hoisted(() => ({
  promoteMutate: vi.fn(),
  demoteMutate: vi.fn(),
  updateMutate: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ showToast }),
}));

vi.mock('@/features/data/hooks/usePlannerPosts', () => ({
  usePromoteIdea: () => ({ mutate: promoteMutate }),
  useDemotePost: () => ({ mutate: demoteMutate }),
  useUpdatePlannerPost: () => ({ mutate: updateMutate }),
}));

import { useKanbanDrop } from './useKanbanDrop';
import type { Idea } from '@/features/data/queries/ideas';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { Platform } from '@/features/data/queries/platforms';

const ideas = [{ id: 'i1', platform_id: null, theme: 'T' } as Idea];
const posts = [{ id: 'po1', status: 'Planned' } as PlannerPost];
const platforms = [{ id: 'p1' } as Platform];

function setup(over: Partial<UseArgs> = {}) {
  const args = {
    ideas,
    posts,
    platforms,
    year: '2026',
    month: 'March',
    ...over,
  };
  const { result } = renderHook(() => useKanbanDrop(args));
  return result.current.onDragEnd;
}

interface UseArgs {
  ideas: Idea[];
  posts: PlannerPost[];
  platforms: Platform[];
  year: string;
  month: string;
}

function event(
  active: { id: string; type: 'idea' | 'planner' } | null,
  overId: string | null
): DragEndEvent {
  return {
    active: active
      ? { id: active.id, data: { current: { type: active.type, id: active.id } } }
      : { id: 'x', data: { current: undefined } },
    over: overId ? { id: overId } : null,
  } as unknown as DragEndEvent;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useKanbanDrop.onDragEnd', () => {
  it('promotes an idea dropped on a status column', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'i1', type: 'idea' }, 'Planned'));
    expect(promoteMutate).toHaveBeenCalledTimes(1);
    const [payload] = promoteMutate.mock.calls[0];
    expect(payload.idea.id).toBe('i1');
    expect(payload.platforms).toBe(platforms);
    expect(payload.options).toMatchObject({
      post_date: '2026-03-01',
      status: 'Planned',
      goal: 'Awareness',
    });
  });

  it('warns and does not promote when there are no platforms', () => {
    const onDragEnd = setup({ platforms: [] });
    onDragEnd(event({ id: 'i1', type: 'idea' }, 'Planned'));
    expect(promoteMutate).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('Add a platform in Settings first');
  });

  it('demotes a planner post dropped on the Idea column', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'po1', type: 'planner' }, 'Idea'));
    expect(demoteMutate).toHaveBeenCalledTimes(1);
    expect(demoteMutate.mock.calls[0][0].id).toBe('po1');
  });

  it('moves a planner post to a different status column', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'po1', type: 'planner' }, 'Publish'));
    expect(updateMutate).toHaveBeenCalledWith({
      id: 'po1',
      patch: { status: 'Publish' },
    });
  });

  it('no-ops when a post is dropped on its current status column', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'po1', type: 'planner' }, 'Planned'));
    expect(updateMutate).not.toHaveBeenCalled();
  });

  it('no-ops when an idea is dropped on the Idea column', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'i1', type: 'idea' }, 'Idea'));
    expect(promoteMutate).not.toHaveBeenCalled();
    expect(demoteMutate).not.toHaveBeenCalled();
  });

  it('ignores events with no drop target', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'i1', type: 'idea' }, null));
    expect(promoteMutate).not.toHaveBeenCalled();
  });

  it('ignores events with no active data', () => {
    const onDragEnd = setup();
    onDragEnd(event(null, 'Planned'));
    expect(promoteMutate).not.toHaveBeenCalled();
  });

  it('ignores a promote whose idea is not found', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'missing', type: 'idea' }, 'Planned'));
    expect(promoteMutate).not.toHaveBeenCalled();
  });

  it('ignores a demote whose post is not found', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'missing', type: 'planner' }, 'Idea'));
    expect(demoteMutate).not.toHaveBeenCalled();
  });

  it('ignores a move whose post is not found', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'missing', type: 'planner' }, 'Publish'));
    expect(updateMutate).not.toHaveBeenCalled();
  });

  it('fires the success toast on promote', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'i1', type: 'idea' }, 'Planned'));
    const [, opts] = promoteMutate.mock.calls[0];
    opts.onSuccess();
    expect(showToast).toHaveBeenCalledWith('Idea moved to Planner');
  });

  it('fires the success toast on demote', () => {
    const onDragEnd = setup();
    onDragEnd(event({ id: 'po1', type: 'planner' }, 'Idea'));
    const [, opts] = demoteMutate.mock.calls[0];
    opts.onSuccess();
    expect(showToast).toHaveBeenCalledWith('Task moved back to Idea Bank');
  });
});
