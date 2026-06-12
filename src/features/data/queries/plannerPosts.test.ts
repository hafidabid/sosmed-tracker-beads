/**
 * Offline unit tests for the planner-post pure logic + insert builder.
 * Mocks '@/lib/supabase' so no DB is required.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { single, insert, from } = vi.hoisted(() => {
  const single = vi.fn();
  const select = vi.fn(() => ({ single }));
  const insert = vi.fn(() => ({ select }));
  const from = vi.fn(() => ({ insert }));
  return { single, insert, from };
});

vi.mock('@/lib/supabase', () => ({
  supabase: { from },
}));

import {
  derivePostMonth,
  resolvePlatformId,
  buildPlannerInsert,
  buildPlannerUpdate,
  addPlannerPost,
} from './plannerPosts';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('derivePostMonth', () => {
  it('maps a mid-year date to its month name', () => {
    expect(derivePostMonth('2026-03-14')).toBe('March');
  });

  it('handles the January boundary', () => {
    expect(derivePostMonth('2026-01-01')).toBe('January');
  });

  it('handles the December boundary', () => {
    expect(derivePostMonth('2026-12-31')).toBe('December');
  });

  it('does not drift across timezones (parses the month component directly)', () => {
    // A naive `new Date('2026-01-01').getMonth()` can roll back to December in
    // negative-offset zones; the direct parse must always yield January.
    expect(derivePostMonth('2026-01-01')).toBe('January');
  });
});

describe('resolvePlatformId', () => {
  it('returns the first platform for a "Multiple" (null) idea', () => {
    expect(
      resolvePlatformId(null, [{ id: 'p1' }, { id: 'p2' }])
    ).toBe('p1');
  });

  it('passes a concrete platform_id through unchanged', () => {
    expect(
      resolvePlatformId('p2', [{ id: 'p1' }, { id: 'p2' }])
    ).toBe('p2');
  });

  it('throws when a "Multiple" idea has no platforms to resolve to', () => {
    expect(() => resolvePlatformId(null, [])).toThrow(/no platforms/);
  });
});

describe('buildPlannerInsert', () => {
  it('sets workspace_id and derives post_month from post_date', () => {
    const payload = buildPlannerInsert('ws-1', {
      platform_id: 'p1',
      post_date: '2026-03-14',
      theme: 'Launch',
    });
    expect(payload).toMatchObject({
      workspace_id: 'ws-1',
      platform_id: 'p1',
      post_date: '2026-03-14',
      post_month: 'March',
      theme: 'Launch',
    });
  });
});

describe('buildPlannerUpdate', () => {
  it('re-derives post_month when post_date is in the patch', () => {
    expect(buildPlannerUpdate({ post_date: '2026-07-04' })).toEqual({
      post_date: '2026-07-04',
      post_month: 'July',
    });
  });

  it('leaves post_month untouched when post_date is absent', () => {
    expect(buildPlannerUpdate({ metric_views: 10 })).toEqual({
      metric_views: 10,
    });
  });
});

describe('addPlannerPost', () => {
  it('sends an insert payload with post_month derived from post_date', async () => {
    single.mockResolvedValue({
      data: { id: 'post-1', post_month: 'March' },
      error: null,
    });

    await addPlannerPost('ws-1', {
      platform_id: 'p1',
      post_date: '2026-03-14',
      theme: 'Launch',
    });

    expect(from).toHaveBeenCalledWith('planner_posts');
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        workspace_id: 'ws-1',
        post_date: '2026-03-14',
        post_month: 'March',
      })
    );
  });

  it('throws when supabase returns an error', async () => {
    single.mockResolvedValue({ data: null, error: new Error('boom') });
    await expect(
      addPlannerPost('ws-1', {
        platform_id: 'p1',
        post_date: '2026-03-14',
        theme: 'x',
      })
    ).rejects.toThrow('boom');
  });
});
