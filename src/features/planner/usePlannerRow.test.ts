/**
 * usePlannerRow tests — the heavy per-row logic: instant local updates,
 * debounced persistence (single fire 1000ms after the last edit, rapid edits
 * collapse to the latest), plus the pure computed/derived helpers.
 *
 * The data hooks are mocked; the debounce is driven with vi.useFakeTimers.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const mutate = vi.fn();

vi.mock('@/features/data/hooks/usePlannerPosts', () => ({
  useUpdatePlannerPost: () => ({ mutate }),
}));

import {
  usePlannerRow,
  deriveDay,
  computeEngagement,
  computeEngagementRate,
} from './usePlannerRow';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';

function makePost(overrides: Partial<PlannerPost> = {}): PlannerPost {
  return {
    id: 'post-1',
    workspace_id: 'ws-1',
    platform_id: 'plat-1',
    post_date: '2026-03-14',
    post_month: 'March',
    theme: 'Theme',
    reference_url: null,
    notes: null,
    goal: 'Awareness',
    status: 'Planned',
    metric_views: 0,
    metric_likes: 0,
    metric_comments: 0,
    metric_reposts: 0,
    metric_saved: 0,
    created_at: '2026-03-01T00:00:00Z',
    ...overrides,
  };
}

describe('pure helpers', () => {
  it('deriveDay maps a date to its weekday abbreviation (timezone-safe)', () => {
    // 2026-03-14 is a Saturday.
    expect(deriveDay('2026-03-14')).toBe('Sat');
    // 2026-03-16 is a Monday.
    expect(deriveDay('2026-03-16')).toBe('Mon');
  });

  it('deriveDay returns "-" for empty / unparseable dates', () => {
    expect(deriveDay('')).toBe('-');
    expect(deriveDay(null)).toBe('-');
    expect(deriveDay('not-a-date')).toBe('-');
  });

  it('computeEngagement sums likes + reposts + comments + saved', () => {
    expect(
      computeEngagement({
        metric_likes: 3,
        metric_reposts: 2,
        metric_comments: 4,
        metric_saved: 1,
      })
    ).toBe(10);
  });

  it('computeEngagementRate divides by views, 1dp + %', () => {
    expect(computeEngagementRate(10, 200)).toBe('5.0%');
  });

  it('computeEngagementRate returns "0%" when views is zero', () => {
    expect(computeEngagementRate(10, 0)).toBe('0%');
  });
});

describe('usePlannerRow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mutate.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('updates local value immediately on edit', () => {
    const { result } = renderHook(() => usePlannerRow(makePost(), 1000));

    act(() => {
      result.current.setField('metric_likes', '7');
    });

    // Local state is updated instantly (snappy UI) — before any timer fires.
    expect(result.current.row.metric_likes).toBe(7);
    expect(mutate).not.toHaveBeenCalled();
  });

  it('coerces metric fields to numbers and recomputes engagement', () => {
    const { result } = renderHook(() => usePlannerRow(makePost(), 1000));

    act(() => {
      result.current.setField('metric_likes', '5');
      result.current.setField('metric_saved', '3');
    });

    expect(result.current.engagement).toBe(8);
    expect(result.current.row.metric_likes).toBe(5);
  });

  it('persists exactly once 1000ms after the last edit', () => {
    const { result } = renderHook(() => usePlannerRow(makePost(), 1000));

    act(() => {
      result.current.setField('theme', 'New theme');
    });

    expect(mutate).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate).toHaveBeenCalledWith({
      id: 'post-1',
      patch: { theme: 'New theme' },
    });
  });

  it('collapses rapid edits to a single persist with the latest accumulated patch', () => {
    const { result } = renderHook(() => usePlannerRow(makePost(), 1000));

    act(() => {
      result.current.setField('metric_likes', '1');
      vi.advanceTimersByTime(300);
      result.current.setField('metric_likes', '2');
      vi.advanceTimersByTime(300);
      result.current.setField('theme', 'Final');
    });

    // No persist yet — every edit reset the 1000ms window.
    expect(mutate).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate).toHaveBeenCalledWith({
      id: 'post-1',
      patch: { metric_likes: 2, theme: 'Final' },
    });
  });

  it('flush persists the pending edit immediately and cancels the timer', () => {
    const { result } = renderHook(() => usePlannerRow(makePost(), 1000));

    act(() => {
      result.current.setField('notes', 'caption');
      result.current.flush();
    });

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate).toHaveBeenCalledWith({
      id: 'post-1',
      patch: { notes: 'caption' },
    });

    // Timer was cancelled by flush — advancing does not double-persist.
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('editing the date carries post_date in the patch (server re-derives month)', () => {
    const { result } = renderHook(() => usePlannerRow(makePost(), 1000));

    act(() => {
      result.current.setField('post_date', '2026-07-02');
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.day).toBe(deriveDay('2026-07-02'));
    expect(mutate).toHaveBeenCalledWith({
      id: 'post-1',
      patch: { post_date: '2026-07-02' },
    });
  });
});
