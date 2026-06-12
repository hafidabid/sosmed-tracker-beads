/**
 * Offline unit tests for the idea query functions.
 * Mocks '@/lib/supabase' with a chainable builder so no DB is required.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { terminal, builder, from } = vi.hoisted(() => {
  const terminal = { data: null as unknown, error: null as unknown };
  const builder: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const m of ['select', 'insert', 'update', 'delete', 'eq', 'order', 'single']) {
    builder[m] = vi.fn(() => builder);
  }
  (builder as Record<string, unknown>).then = (
    resolve: (v: unknown) => unknown
  ) => resolve(terminal);
  const from = vi.fn(() => builder);
  return { terminal, builder, from };
});

vi.mock('@/lib/supabase', () => ({ supabase: { from } }));

import { listIdeas, addIdea, updateIdea, deleteIdea } from './ideas';

beforeEach(() => {
  vi.clearAllMocks();
  terminal.data = null;
  terminal.error = null;
});

describe('listIdeas', () => {
  it('queries ideas for the workspace, newest first', async () => {
    terminal.data = [{ id: 'i1' }];
    const rows = await listIdeas('ws-1');
    expect(from).toHaveBeenCalledWith('ideas');
    expect(builder.eq).toHaveBeenCalledWith('workspace_id', 'ws-1');
    expect(builder.order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(rows).toEqual([{ id: 'i1' }]);
  });

  it('returns [] when data is null', async () => {
    expect(await listIdeas('ws-1')).toEqual([]);
  });

  it('throws on error', async () => {
    terminal.error = new Error('boom');
    await expect(listIdeas('ws-1')).rejects.toThrow('boom');
  });
});

describe('addIdea', () => {
  it('inserts an idea with the workspace id and input fields', async () => {
    terminal.data = { id: 'i1' };
    await addIdea('ws-1', {
      theme: 'T',
      platform_id: null,
      reference_url: 'u',
      notes: 'n',
    });
    expect(from).toHaveBeenCalledWith('ideas');
    expect(builder.insert).toHaveBeenCalledWith({
      workspace_id: 'ws-1',
      theme: 'T',
      platform_id: null,
      reference_url: 'u',
      notes: 'n',
    });
  });

  it('throws on error', async () => {
    terminal.error = new Error('nope');
    await expect(
      addIdea('ws-1', { theme: 'T', platform_id: null, reference_url: null, notes: null })
    ).rejects.toThrow('nope');
  });
});

describe('updateIdea', () => {
  it('patches the idea by id', async () => {
    terminal.data = { id: 'i1', theme: 'X' };
    const row = await updateIdea('i1', { theme: 'X' });
    expect(from).toHaveBeenCalledWith('ideas');
    expect(builder.update).toHaveBeenCalledWith({ theme: 'X' });
    expect(builder.eq).toHaveBeenCalledWith('id', 'i1');
    expect(row).toEqual({ id: 'i1', theme: 'X' });
  });

  it('throws on error', async () => {
    terminal.error = new Error('upd');
    await expect(updateIdea('i1', { theme: 'X' })).rejects.toThrow('upd');
  });
});

describe('deleteIdea', () => {
  it('deletes by id', async () => {
    await deleteIdea('i1');
    expect(builder.delete).toHaveBeenCalled();
    expect(builder.eq).toHaveBeenCalledWith('id', 'i1');
  });

  it('throws on error', async () => {
    terminal.error = new Error('del');
    await expect(deleteIdea('i1')).rejects.toThrow('del');
  });
});
