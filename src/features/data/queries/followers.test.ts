/**
 * Offline unit tests for the followers query functions.
 * Mocks '@/lib/supabase' with a chainable builder so no DB is required.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { terminal, builder, from } = vi.hoisted(() => {
  const terminal = { data: null as unknown, error: null as unknown };
  const builder: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const m of ['select', 'upsert', 'eq', 'single']) {
    builder[m] = vi.fn(() => builder);
  }
  (builder as Record<string, unknown>).then = (
    resolve: (v: unknown) => unknown
  ) => resolve(terminal);
  const from = vi.fn(() => builder);
  return { terminal, builder, from };
});

vi.mock('@/lib/supabase', () => ({ supabase: { from } }));

import {
  listTargets,
  listTracking,
  setTarget,
  setMonthlyActual,
} from './followers';

beforeEach(() => {
  vi.clearAllMocks();
  terminal.data = null;
  terminal.error = null;
});

describe('listTargets', () => {
  it('filters by workspace and year', async () => {
    terminal.data = [{ id: 't1' }];
    const rows = await listTargets('ws-1', 2026);
    expect(from).toHaveBeenCalledWith('follower_targets');
    expect(builder.eq).toHaveBeenCalledWith('workspace_id', 'ws-1');
    expect(builder.eq).toHaveBeenCalledWith('year', 2026);
    expect(rows).toEqual([{ id: 't1' }]);
  });

  it('returns [] when null and throws on error', async () => {
    expect(await listTargets('ws-1', 2026)).toEqual([]);
    terminal.error = new Error('boom');
    await expect(listTargets('ws-1', 2026)).rejects.toThrow('boom');
  });
});

describe('listTracking', () => {
  it('filters by workspace and year', async () => {
    terminal.data = [{ id: 'tr1' }];
    const rows = await listTracking('ws-1', 2026);
    expect(from).toHaveBeenCalledWith('followers_tracking');
    expect(builder.eq).toHaveBeenCalledWith('workspace_id', 'ws-1');
    expect(builder.eq).toHaveBeenCalledWith('year', 2026);
    expect(rows).toEqual([{ id: 'tr1' }]);
  });

  it('returns [] when null and throws on error', async () => {
    expect(await listTracking('ws-1', 2026)).toEqual([]);
    terminal.error = new Error('boom');
    await expect(listTracking('ws-1', 2026)).rejects.toThrow('boom');
  });
});

describe('setTarget', () => {
  it('upserts on the (workspace, platform, year) constraint', async () => {
    terminal.data = { id: 't1' };
    await setTarget('ws-1', 'p1', 2026, 1000);
    expect(from).toHaveBeenCalledWith('follower_targets');
    expect(builder.upsert).toHaveBeenCalledWith(
      { workspace_id: 'ws-1', platform_id: 'p1', year: 2026, target: 1000 },
      { onConflict: 'workspace_id,platform_id,year' }
    );
  });

  it('throws on error', async () => {
    terminal.error = new Error('up');
    await expect(setTarget('ws-1', 'p1', 2026, 1)).rejects.toThrow('up');
  });
});

describe('setMonthlyActual', () => {
  it('upserts on the (workspace, platform, year, month) constraint', async () => {
    terminal.data = { id: 'tr1' };
    await setMonthlyActual('ws-1', 'p1', 2026, 'March', 500);
    expect(from).toHaveBeenCalledWith('followers_tracking');
    expect(builder.upsert).toHaveBeenCalledWith(
      {
        workspace_id: 'ws-1',
        platform_id: 'p1',
        year: 2026,
        month: 'March',
        actual_followers: 500,
      },
      { onConflict: 'workspace_id,platform_id,year,month' }
    );
  });

  it('throws on error', async () => {
    terminal.error = new Error('up');
    await expect(
      setMonthlyActual('ws-1', 'p1', 2026, 'March', 1)
    ).rejects.toThrow('up');
  });
});
