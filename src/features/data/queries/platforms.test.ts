/**
 * Offline unit tests for the platform query functions.
 * Mocks '@/lib/supabase' with a chainable builder so no DB is required.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { terminal, builder, from } = vi.hoisted(() => {
  // `terminal` is the awaited result of the chain ({ data, error }).
  const terminal = { data: null as unknown, error: null as unknown };
  const builder: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const m of ['select', 'insert', 'update', 'delete', 'eq', 'order', 'single']) {
    builder[m] = vi.fn(() => builder);
  }
  // Make the builder thenable so `await chain` resolves to `terminal`.
  (builder as Record<string, unknown>).then = (
    resolve: (v: unknown) => unknown
  ) => resolve(terminal);
  const from = vi.fn(() => builder);
  return { terminal, builder, from };
});

vi.mock('@/lib/supabase', () => ({ supabase: { from } }));

import { listPlatforms, addPlatform, deletePlatform } from './platforms';

beforeEach(() => {
  vi.clearAllMocks();
  terminal.data = null;
  terminal.error = null;
});

describe('listPlatforms', () => {
  it('queries platforms for the workspace ordered by created_at', async () => {
    terminal.data = [{ id: 'p1' }];
    const rows = await listPlatforms('ws-1');
    expect(from).toHaveBeenCalledWith('platforms');
    expect(builder.select).toHaveBeenCalledWith('*');
    expect(builder.eq).toHaveBeenCalledWith('workspace_id', 'ws-1');
    expect(builder.order).toHaveBeenCalledWith('created_at', { ascending: true });
    expect(rows).toEqual([{ id: 'p1' }]);
  });

  it('returns [] when data is null', async () => {
    terminal.data = null;
    expect(await listPlatforms('ws-1')).toEqual([]);
  });

  it('throws on error', async () => {
    terminal.error = new Error('boom');
    await expect(listPlatforms('ws-1')).rejects.toThrow('boom');
  });
});

describe('addPlatform', () => {
  it('inserts a platform with workspace_id and name', async () => {
    terminal.data = { id: 'p1', name: 'IG' };
    const row = await addPlatform('ws-1', 'IG');
    expect(from).toHaveBeenCalledWith('platforms');
    expect(builder.insert).toHaveBeenCalledWith({ workspace_id: 'ws-1', name: 'IG' });
    expect(row).toEqual({ id: 'p1', name: 'IG' });
  });

  it('throws on error', async () => {
    terminal.error = new Error('nope');
    await expect(addPlatform('ws-1', 'IG')).rejects.toThrow('nope');
  });
});

describe('deletePlatform', () => {
  it('deletes by id', async () => {
    await deletePlatform('p1');
    expect(from).toHaveBeenCalledWith('platforms');
    expect(builder.delete).toHaveBeenCalled();
    expect(builder.eq).toHaveBeenCalledWith('id', 'p1');
  });

  it('throws on error', async () => {
    terminal.error = new Error('del');
    await expect(deletePlatform('p1')).rejects.toThrow('del');
  });
});
