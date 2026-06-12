/**
 * Dashboard metrics — PURE functions ported from the prototype `Dashboard`
 * component (docs/prototype.html ~340-525). No React, no DB; everything is a
 * deterministic transform over plain rows so it can be unit-tested in isolation.
 *
 * DATA MAPPING (prototype → DB):
 *   p.views    → metric_views
 *   p.likes    → metric_likes
 *   p.comment  → metric_comments
 *   p.repost   → metric_reposts
 *   p.saved    → metric_saved
 *   p.date     → post_date   (year is `post_date.split('-')[0]`)
 *   p.month    → post_month
 *   p.platform → platform name resolved from platform_id via the platforms list
 *   p.status   → status      (only 'Publish' counts)
 *
 * Followers come from `followers_tracking` (actual_followers per platform/month).
 * Aggregate views (Full Year / YTD) use the prototype "latest non-zero monthly
 * actual" rule; a single month reads that month's actual directly.
 *
 * FORMULAS:
 *   engagement = likes + reposts + comments + saved
 *   engRate    = views > 0 ? (engagement / views) * 100 : 0
 */
import { MONTHS } from '@/lib/constants';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { FollowerTracking } from '@/features/data/queries/followers';

export const YTD_LABEL = 'Year-To-Date (YTD)';
export const FULL_YEAR_LABEL = 'Full Year';

/** Months January..currentMonth (inclusive), used for the YTD period. */
export function ytdMonths(now: Date = new Date()): readonly string[] {
  return MONTHS.slice(0, now.getMonth() + 1);
}

/** A period is "aggregate" (Full Year or YTD) — growth badges are suppressed. */
export function isAggregatePeriod(month: string): boolean {
  return month === FULL_YEAR_LABEL || month === YTD_LABEL;
}

/** Minimal platform shape needed to resolve a post's platform name. */
export interface PlatformLike {
  id: string;
  name: string;
}

export interface MetricFilters {
  year: string;
  month: string;
  /** Platform NAME ('All' or a platform name). */
  platform: string;
  /** Workspace platforms — resolves platform_id → name. */
  platforms: PlatformLike[];
}

export interface MetricTotals {
  views: number;
  likes: number;
  comment: number;
  repost: number;
  saved: number;
  engagement: number;
  followers: number;
  engRate: number;
  totalPosts: number;
}

/** Per-month metric series row for the trend chart. */
export interface ChartMetricSet {
  views: number;
  likes: number;
  comment: number;
  repost: number;
  saved: number;
  engagement: number;
}

export interface ChartPoint {
  month: string;
  metrics: ChartMetricSet;
  /** Last post theme for the month, or 'No Posts'. */
  tooltip: string;
  /** 3-letter month label. */
  label: string;
}

export interface PlatformEngRate {
  platform: string;
  engRate: number;
  prevEngRate: number;
  delta: number;
  posts: number;
}

/** Map platform_id → name; unknown ids fall back to the id string. */
function nameResolver(platforms: PlatformLike[]): (id: string) => string {
  const byId = new Map(platforms.map((p) => [p.id, p.name]));
  return (id: string) => byId.get(id) ?? id;
}

/** Year component of a `YYYY-MM-DD` post_date (prototype: `date.split('-')[0]`). */
function postYear(post: PlannerPost): string {
  const dateStr = post.post_date ? String(post.post_date) : '';
  return dateStr.split('-')[0] ?? '';
}

/**
 * Does this post fall in the selected period+platform? Only 'Publish' posts
 * ever match. `month` honors Full Year / YTD / a single month.
 */
function postMatches(
  post: PlannerPost,
  filters: { year: string; month: string; platform: string },
  resolveName: (id: string) => string,
  ytd: readonly string[]
): boolean {
  if (post.status !== 'Publish') return false;
  if (postYear(post) !== String(filters.year)) return false;

  let matchMonth = true;
  if (filters.month === YTD_LABEL) matchMonth = ytd.includes(post.post_month);
  else if (filters.month !== FULL_YEAR_LABEL)
    matchMonth = post.post_month === filters.month;
  if (!matchMonth) return false;

  const matchPlatform =
    filters.platform === 'All' ||
    resolveName(post.platform_id) === filters.platform;
  return matchPlatform;
}

const num = (v: number | null | undefined): number => Number(v) || 0;

/**
 * Compute the period totals for the active filters (prototype `calcMetrics`).
 * Only 'Publish' posts count. Followers honor the aggregate "latest non-zero"
 * rule for Full Year / YTD and the direct monthly actual for a single month.
 */
export function calcMetrics(
  posts: PlannerPost[],
  followers: FollowerTracking[],
  filters: MetricFilters,
  now: Date = new Date()
): MetricTotals {
  const resolveName = nameResolver(filters.platforms);
  const ytd = ytdMonths(now);
  const aggregate = isAggregatePeriod(filters.month);

  let views = 0,
    likes = 0,
    comment = 0,
    repost = 0,
    saved = 0,
    engagement = 0;

  const matched = posts.filter((p) =>
    postMatches(p, filters, resolveName, ytd)
  );

  for (const p of matched) {
    views += num(p.metric_views);
    likes += num(p.metric_likes);
    comment += num(p.metric_comments);
    repost += num(p.metric_reposts);
    saved += num(p.metric_saved);
    engagement +=
      num(p.metric_likes) +
      num(p.metric_reposts) +
      num(p.metric_comments) +
      num(p.metric_saved);
  }

  // Followers: sum across all platforms when platform === 'All', else one.
  const platformNames =
    filters.platform === 'All'
      ? filters.platforms.map((p) => p.name)
      : [filters.platform];

  let followersTotal = 0;
  for (const name of platformNames) {
    followersTotal += followersForPlatform(
      followers,
      filters.platforms,
      name,
      filters.year,
      filters.month,
      aggregate
    );
  }

  const engRate = views > 0 ? (engagement / views) * 100 : 0;
  return {
    views,
    likes,
    comment,
    repost,
    saved,
    engagement,
    followers: followersTotal,
    engRate,
    totalPosts: matched.length,
  };
}

/**
 * Follower count for one platform. Aggregate → latest non-zero monthly actual
 * across MONTHS order; single month → that month's actual (or 0).
 */
function followersForPlatform(
  followers: FollowerTracking[],
  platforms: PlatformLike[],
  platformName: string,
  year: string,
  month: string,
  aggregate: boolean
): number {
  const platform = platforms.find((p) => p.name === platformName);
  if (!platform) return 0;

  const rows = followers.filter(
    (f) => f.platform_id === platform.id && String(f.year) === String(year)
  );
  const byMonth = new Map(rows.map((r) => [r.month, num(r.actual_followers)]));

  if (aggregate) {
    let latest = 0;
    for (const m of MONTHS) {
      const v = byMonth.get(m) ?? 0;
      if (v > 0) latest = v;
    }
    return latest;
  }
  return byMonth.get(month) ?? 0;
}

/**
 * Month-over-month growth percentage (prototype `getGrowth`).
 * No previous / prev 0 → 100% when curr > 0, else 0%.
 */
export function getGrowth(
  curr: number,
  prev: number | null | undefined
): number {
  if (!prev || prev === 0) return curr > 0 ? 100 : 0;
  return ((curr - prev) / prev) * 100;
}

/** The previous month name for a single-month period, or null. */
export function previousMonth(month: string): string | null {
  const idx = MONTHS.indexOf(month as (typeof MONTHS)[number]);
  return idx > 0 ? MONTHS[idx - 1] : null;
}

/**
 * Per-month metric series for the trend chart (prototype `chartData`).
 * Always returns 12 points (Jan..Dec) in MONTHS order; months with no matching
 * publish post are zeroed and tooltip = 'No Posts'. The platform/period filter
 * applies, but every selected month is bucketed by its own `post_month`.
 */
export function buildChartData(
  posts: PlannerPost[],
  filters: { year: string; month: string; platform: string; platforms: PlatformLike[] },
  now: Date = new Date()
): ChartPoint[] {
  const resolveName = nameResolver(filters.platforms);
  const ytd = ytdMonths(now);

  const buckets = new Map<
    string,
    { metrics: ChartMetricSet; title: string }
  >();
  for (const m of MONTHS) {
    buckets.set(m, {
      metrics: { views: 0, likes: 0, comment: 0, repost: 0, saved: 0, engagement: 0 },
      title: '',
    });
  }

  const matched = posts.filter((p) =>
    postMatches(p, filters, resolveName, ytd)
  );

  for (const p of matched) {
    const bucket = buckets.get(p.post_month);
    if (!bucket) continue;
    bucket.metrics.views += num(p.metric_views);
    bucket.metrics.likes += num(p.metric_likes);
    bucket.metrics.comment += num(p.metric_comments);
    bucket.metrics.repost += num(p.metric_reposts);
    bucket.metrics.saved += num(p.metric_saved);
    bucket.metrics.engagement +=
      num(p.metric_likes) +
      num(p.metric_reposts) +
      num(p.metric_comments) +
      num(p.metric_saved);
    bucket.title = p.theme;
  }

  return MONTHS.map((m) => {
    const bucket = buckets.get(m)!;
    return {
      month: m,
      metrics: bucket.metrics,
      tooltip: bucket.title || 'No Posts',
      label: m.substring(0, 3),
    };
  });
}

/**
 * Engagement rate per platform for the current period, with the delta vs the
 * previous month (prototype `platformEngRates`). Sorted by engRate descending.
 * In aggregate periods there is no previous month, so delta = 0.
 */
export function platformEngRates(
  posts: PlannerPost[],
  followers: FollowerTracking[],
  filters: MetricFilters,
  now: Date = new Date()
): PlatformEngRate[] {
  const aggregate = isAggregatePeriod(filters.month);
  const prevMonth = aggregate ? null : previousMonth(filters.month);

  return filters.platforms
    .map((plat) => {
      const curr = calcMetrics(
        posts,
        followers,
        { ...filters, platform: plat.name },
        now
      );
      const prev =
        !aggregate && prevMonth
          ? calcMetrics(
              posts,
              followers,
              { ...filters, month: prevMonth, platform: plat.name },
              now
            )
          : null;

      const prevEngRate = prev ? prev.engRate : 0;
      return {
        platform: plat.name,
        engRate: curr.engRate,
        prevEngRate,
        delta: aggregate ? 0 : curr.engRate - prevEngRate,
        posts: curr.totalPosts,
      };
    })
    .sort((a, b) => b.engRate - a.engRate);
}

/**
 * Post counts per platform (plus an 'All' total) for the active period — drives
 * the slicer badges (prototype `platformPostCounters`). Platform filter is NOT
 * applied here (counts are always per-platform across the period).
 */
export function platformPostCounts(
  posts: PlannerPost[],
  filters: { year: string; month: string; platforms: PlatformLike[] },
  now: Date = new Date()
): Record<string, number> {
  const resolveName = nameResolver(filters.platforms);
  const ytd = ytdMonths(now);

  const counters: Record<string, number> = { All: 0 };
  for (const p of filters.platforms) counters[p.name] = 0;

  for (const p of posts) {
    if (
      !postMatches(
        p,
        { year: filters.year, month: filters.month, platform: 'All' },
        resolveName,
        ytd
      )
    )
      continue;
    counters.All += 1;
    const name = resolveName(p.platform_id);
    if (counters[name] !== undefined) counters[name] += 1;
  }
  return counters;
}
