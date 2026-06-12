/**
 * usePlannerRow — per-row local state + debounced persistence for the Planner
 * inline table (Unit U8). This is where the row's heavy logic lives:
 *
 *   1. Holds an OPTIMISTIC local copy of the post so inline edits feel instant.
 *   2. Persists edits to the server via a 1000ms debounce (`useDebouncedMutation`
 *      wrapping `useUpdatePlannerPost`). Rapid edits collapse to ONE persist with
 *      the latest value.
 *   3. Re-derives the `day` (and lets the data layer re-derive `post_month`) when
 *      the date changes — `updatePlannerPost` re-derives `post_month` server-side
 *      whenever `post_date` is part of the patch.
 *   4. Exposes the computed columns (Total Engagement + Engagement Rate).
 *
 * The component (`PlannerRow`) renders from `row` and calls `setField` on every
 * keystroke/change. It should call `flush()` on blur so a pending edit isn't lost
 * if the user navigates away before the debounce fires.
 */
import * as React from 'react';
import type { TablesUpdate } from '@/lib/database.types';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import { useUpdatePlannerPost } from '@/features/data/hooks/usePlannerPosts';
import { useDebouncedMutation } from '@/features/data/useDebouncedMutation';
import { DAYS } from '@/lib/constants';

/** Editable fields on a planner row (everything except computed/derived). */
export type PlannerPatch = TablesUpdate<'planner_posts'>;

/** Numeric metric fields — `setField` coerces these to numbers. */
const METRIC_FIELDS = new Set<keyof PlannerPost>([
  'metric_views',
  'metric_likes',
  'metric_comments',
  'metric_reposts',
  'metric_saved',
]);

/**
 * Day-of-week abbreviation (Sun..Sat) from a `YYYY-MM-DD` date.
 * Pure + timezone-safe: parses the components directly so a UTC date string
 * always maps to the same weekday regardless of the runtime timezone. Returns
 * '-' for an unparseable date.
 */
export function deriveDay(postDate: string | null | undefined): string {
  if (!postDate) return '-';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(postDate);
  if (!m) return '-';
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(date.getTime())) return '-';
  return DAYS[date.getUTCDay()] ?? '-';
}

/** Total Engagement = likes + reposts + comments + saved. */
export function computeEngagement(post: {
  metric_likes: number;
  metric_reposts: number;
  metric_comments: number;
  metric_saved: number;
}): number {
  return (
    (Number(post.metric_likes) || 0) +
    (Number(post.metric_reposts) || 0) +
    (Number(post.metric_comments) || 0) +
    (Number(post.metric_saved) || 0)
  );
}

/**
 * Engagement Rate = engagement / views * 100, formatted to 1 dp with a `%`.
 * Returns '0%' when views is zero (avoids divide-by-zero), matching the prototype.
 */
export function computeEngagementRate(
  engagement: number,
  views: number
): string {
  const v = Number(views) || 0;
  if (v <= 0) return '0%';
  return `${((engagement / v) * 100).toFixed(1)}%`;
}

export interface UsePlannerRowResult {
  /** Optimistic local copy of the post (re-render source for the cells). */
  row: PlannerPost;
  /** Derived weekday abbreviation for the Day column. */
  day: string;
  /** Total Engagement (likes + reposts + comments + saved). */
  engagement: number;
  /** Engagement Rate string ('0%' when views are 0). */
  engagementRate: string;
  /** Update one field: instant local update + debounced persist. */
  setField: <K extends keyof PlannerPost>(
    field: K,
    value: PlannerPost[K] | string
  ) => void;
  /** Persist any pending edit immediately (call on blur). */
  flush: () => void;
}

/**
 * Encapsulates a single row's local state and its debounced persistence.
 * `delayMs` is injectable for tests; production uses the 1000ms default.
 */
export function usePlannerRow(
  post: PlannerPost,
  delayMs = 1000
): UsePlannerRowResult {
  const update = useUpdatePlannerPost();

  // The persist target receives the *patch* to send. The debounce collapses
  // rapid edits to a single mutation carrying the latest accumulated patch.
  const { setValue, flush: flushDebounce } = useDebouncedMutation<{
    id: string;
    patch: PlannerPatch;
  }>((payload) => {
    if (!payload) return;
    update.mutate(payload);
  }, delayMs);

  // Optimistic local copy. Seeded from the post; re-synced when the underlying
  // post identity changes (e.g. the query refetches a different row into this slot).
  const [row, setRow] = React.useState<PlannerPost>(post);
  const lastPostId = React.useRef(post.id);
  React.useEffect(() => {
    if (post.id !== lastPostId.current) {
      lastPostId.current = post.id;
      setRow(post);
    }
  }, [post]);

  // Accumulate the pending patch across edits so the single debounced persist
  // carries every field the user touched, not just the last one.
  const pendingPatch = React.useRef<PlannerPatch>({});

  const setField = React.useCallback(
    <K extends keyof PlannerPost>(
      field: K,
      value: PlannerPost[K] | string
    ) => {
      const coerced = (
        METRIC_FIELDS.has(field) ? Number(value) || 0 : value
      ) as PlannerPost[K];

      setRow((prev) => ({ ...prev, [field]: coerced }));
      pendingPatch.current = {
        ...pendingPatch.current,
        [field]: coerced,
      };
      setValue({ id: post.id, patch: pendingPatch.current });
    },
    [post.id, setValue]
  );

  const flush = React.useCallback(() => {
    flushDebounce();
    pendingPatch.current = {};
  }, [flushDebounce]);

  const day = deriveDay(row.post_date);
  const engagement = computeEngagement(row);
  const engagementRate = computeEngagementRate(engagement, row.metric_views);

  return { row, day, engagement, engagementRate, setField, flush };
}
