import { describe, it, expect } from 'vitest';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { FollowerTracking } from '@/features/data/queries/followers';
import {
  calcMetrics,
  getGrowth,
  buildChartData,
  platformEngRates,
  platformPostCounts,
  previousMonth,
  ytdMonths,
  isAggregatePeriod,
  YTD_LABEL,
  type PlatformLike,
} from './metrics';

const PLATFORMS: PlatformLike[] = [
  { id: 'ig', name: 'Instagram' },
  { id: 'yt', name: 'YouTube' },
];

/** Build a planner post with sane defaults; override per test. */
function makePost(over: Partial<PlannerPost>): PlannerPost {
  return {
    id: over.id ?? Math.random().toString(36).slice(2),
    workspace_id: 'ws',
    platform_id: 'ig',
    post_date: '2026-03-10',
    post_month: 'March',
    theme: 'Theme',
    reference_url: null,
    notes: null,
    goal: 'Awareness',
    status: 'Publish',
    metric_views: 0,
    metric_likes: 0,
    metric_comments: 0,
    metric_reposts: 0,
    metric_saved: 0,
    created_at: '2026-03-10T00:00:00Z',
    ...over,
  };
}

// A deterministic "now" so YTD = Jan..June.
const NOW = new Date('2026-06-15T12:00:00Z');

describe('isAggregatePeriod', () => {
  it('treats Full Year and YTD as aggregate, months as not', () => {
    expect(isAggregatePeriod('Full Year')).toBe(true);
    expect(isAggregatePeriod(YTD_LABEL)).toBe(true);
    expect(isAggregatePeriod('March')).toBe(false);
  });
});

describe('ytdMonths', () => {
  it('returns January..current month inclusive', () => {
    expect(ytdMonths(NOW)).toEqual([
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
    ]);
  });
});

describe('previousMonth', () => {
  it('returns the prior month, or null for January / aggregate labels', () => {
    expect(previousMonth('March')).toBe('February');
    expect(previousMonth('January')).toBeNull();
    expect(previousMonth('Full Year')).toBeNull();
  });
});

describe('getGrowth', () => {
  it('prev 0 or missing -> 100 when curr > 0, else 0', () => {
    expect(getGrowth(50, 0)).toBe(100);
    expect(getGrowth(50, null)).toBe(100);
    expect(getGrowth(50, undefined)).toBe(100);
    expect(getGrowth(0, 0)).toBe(0);
    expect(getGrowth(0, null)).toBe(0);
  });

  it('computes percentage change otherwise', () => {
    expect(getGrowth(150, 100)).toBe(50);
    expect(getGrowth(50, 100)).toBe(-50);
    expect(getGrowth(100, 100)).toBe(0);
  });
});

describe('calcMetrics', () => {
  it('counts ONLY Publish posts; non-publish are excluded', () => {
    const posts = [
      makePost({
        status: 'Publish',
        metric_views: 1000,
        metric_likes: 10,
        metric_reposts: 5,
        metric_comments: 3,
        metric_saved: 2,
      }),
      makePost({ status: 'Planned', metric_views: 9999, metric_likes: 999 }),
      makePost({ status: 'In Progress', metric_views: 9999 }),
      makePost({ status: 'On Hold', metric_views: 9999 }),
    ];
    const m = calcMetrics(posts, [], {
      year: '2026',
      month: 'Full Year',
      platform: 'All',
      platforms: PLATFORMS,
    }, NOW);

    expect(m.totalPosts).toBe(1);
    expect(m.views).toBe(1000);
    expect(m.likes).toBe(10);
    expect(m.repost).toBe(5);
    expect(m.comment).toBe(3);
    expect(m.saved).toBe(2);
    // engagement = likes + reposts + comments + saved = 20
    expect(m.engagement).toBe(20);
    // engRate = 20 / 1000 * 100 = 2.0
    expect(m.engRate).toBeCloseTo(2.0, 6);
  });

  it('engRate is 0 when views are 0 (no divide-by-zero)', () => {
    const posts = [
      makePost({ metric_views: 0, metric_likes: 5, metric_reposts: 5 }),
    ];
    const m = calcMetrics(posts, [], {
      year: '2026',
      month: 'Full Year',
      platform: 'All',
      platforms: PLATFORMS,
    }, NOW);
    expect(m.engagement).toBe(10);
    expect(m.engRate).toBe(0);
  });

  it('filters by year via post_date prefix', () => {
    const posts = [
      makePost({ post_date: '2026-03-10', post_month: 'March', metric_views: 100 }),
      makePost({ post_date: '2025-03-10', post_month: 'March', metric_views: 500 }),
    ];
    const m = calcMetrics(posts, [], {
      year: '2026',
      month: 'Full Year',
      platform: 'All',
      platforms: PLATFORMS,
    }, NOW);
    expect(m.views).toBe(100);
    expect(m.totalPosts).toBe(1);
  });

  it('single month vs Full Year vs YTD select the right posts', () => {
    const posts = [
      makePost({ post_month: 'February', post_date: '2026-02-01', metric_views: 10 }),
      makePost({ post_month: 'March', post_date: '2026-03-01', metric_views: 20 }),
      makePost({ post_month: 'August', post_date: '2026-08-01', metric_views: 40 }),
    ];
    const base = { year: '2026', platform: 'All', platforms: PLATFORMS };

    // Single month
    expect(calcMetrics(posts, [], { ...base, month: 'March' }, NOW).views).toBe(20);
    // Full Year -> all three
    expect(calcMetrics(posts, [], { ...base, month: 'Full Year' }, NOW).views).toBe(70);
    // YTD (Jan..June with NOW) -> Feb + March, NOT August
    expect(calcMetrics(posts, [], { ...base, month: YTD_LABEL }, NOW).views).toBe(30);
  });

  it('filters by platform name (resolved from platform_id)', () => {
    const posts = [
      makePost({ platform_id: 'ig', metric_views: 100 }),
      makePost({ platform_id: 'yt', metric_views: 200 }),
    ];
    const base = { year: '2026', month: 'Full Year', platforms: PLATFORMS };
    expect(calcMetrics(posts, [], { ...base, platform: 'Instagram' }, NOW).views).toBe(100);
    expect(calcMetrics(posts, [], { ...base, platform: 'YouTube' }, NOW).views).toBe(200);
    expect(calcMetrics(posts, [], { ...base, platform: 'All' }, NOW).views).toBe(300);
  });

  describe('followers', () => {
    const tracking: FollowerTracking[] = [
      { id: 't1', workspace_id: 'ws', platform_id: 'ig', year: 2026, month: 'January', actual_followers: 100 },
      { id: 't2', workspace_id: 'ws', platform_id: 'ig', year: 2026, month: 'March', actual_followers: 300 },
      { id: 't3', workspace_id: 'ws', platform_id: 'ig', year: 2026, month: 'May', actual_followers: 0 },
      { id: 't4', workspace_id: 'ws', platform_id: 'yt', year: 2026, month: 'February', actual_followers: 50 },
    ];

    it('aggregate uses the LATEST non-zero monthly actual per platform', () => {
      const m = calcMetrics([], tracking, {
        year: '2026',
        month: 'Full Year',
        platform: 'All',
        platforms: PLATFORMS,
      }, NOW);
      // ig latest non-zero = March (300; May's 0 ignored), yt = Feb (50)
      expect(m.followers).toBe(350);
    });

    it('single platform aggregate isolates that platform', () => {
      const m = calcMetrics([], tracking, {
        year: '2026',
        month: 'Full Year',
        platform: 'Instagram',
        platforms: PLATFORMS,
      }, NOW);
      expect(m.followers).toBe(300);
    });

    it('single month reads that month actual directly (or 0)', () => {
      const jan = calcMetrics([], tracking, {
        year: '2026',
        month: 'January',
        platform: 'Instagram',
        platforms: PLATFORMS,
      }, NOW);
      expect(jan.followers).toBe(100);

      const apr = calcMetrics([], tracking, {
        year: '2026',
        month: 'April',
        platform: 'Instagram',
        platforms: PLATFORMS,
      }, NOW);
      expect(apr.followers).toBe(0);
    });
  });
});

describe('buildChartData', () => {
  it('returns 12 months and sums metrics per month', () => {
    const posts = [
      makePost({ post_month: 'March', post_date: '2026-03-01', metric_likes: 5, metric_reposts: 1, metric_comments: 2, metric_saved: 0, metric_views: 100, theme: 'Spring' }),
      makePost({ post_month: 'March', post_date: '2026-03-15', metric_likes: 5, metric_reposts: 1, metric_comments: 0, metric_saved: 2, metric_views: 50, theme: 'Spring B' }),
      makePost({ post_month: 'July', post_date: '2026-07-01', metric_likes: 10, metric_views: 200, theme: 'Summer' }),
    ];
    const data = buildChartData(posts, {
      year: '2026',
      month: 'Full Year',
      platform: 'All',
      platforms: PLATFORMS,
    }, NOW);

    expect(data).toHaveLength(12);
    expect(data[0].month).toBe('January');
    expect(data[0].label).toBe('Jan');

    const march = data.find((d) => d.month === 'March')!;
    expect(march.metrics.views).toBe(150);
    expect(march.metrics.likes).toBe(10);
    // engagement = likes(10) + reposts(2) + comments(2) + saved(2) = 16
    expect(march.metrics.engagement).toBe(16);
    expect(march.tooltip).toBe('Spring B'); // last post theme

    const january = data.find((d) => d.month === 'January')!;
    expect(january.metrics.views).toBe(0);
    expect(january.tooltip).toBe('No Posts');
  });

  it('honors the platform filter', () => {
    const posts = [
      makePost({ platform_id: 'ig', post_month: 'March', metric_views: 100 }),
      makePost({ platform_id: 'yt', post_month: 'March', metric_views: 200 }),
    ];
    const data = buildChartData(posts, {
      year: '2026',
      month: 'Full Year',
      platform: 'YouTube',
      platforms: PLATFORMS,
    }, NOW);
    const march = data.find((d) => d.month === 'March')!;
    expect(march.metrics.views).toBe(200);
  });

  it('excludes non-publish posts', () => {
    const posts = [
      makePost({ post_month: 'March', status: 'Planned', metric_views: 999 }),
    ];
    const data = buildChartData(posts, {
      year: '2026',
      month: 'Full Year',
      platform: 'All',
      platforms: PLATFORMS,
    }, NOW);
    expect(data.find((d) => d.month === 'March')!.metrics.views).toBe(0);
  });
});

describe('platformEngRates', () => {
  it('aggregates per platform and sorts by engRate desc', () => {
    const posts = [
      // Instagram: 1 post, eng 20 / views 1000 = 2.0%
      makePost({ platform_id: 'ig', post_month: 'March', metric_views: 1000, metric_likes: 20 }),
      // YouTube: 1 post, eng 50 / views 1000 = 5.0%
      makePost({ platform_id: 'yt', post_month: 'March', metric_views: 1000, metric_likes: 50 }),
    ];
    const rates = platformEngRates(posts, [], {
      year: '2026',
      month: 'Full Year',
      platform: 'All',
      platforms: PLATFORMS,
    }, NOW);

    expect(rates.map((r) => r.platform)).toEqual(['YouTube', 'Instagram']);
    expect(rates[0].engRate).toBeCloseTo(5.0, 6);
    expect(rates[1].engRate).toBeCloseTo(2.0, 6);
    expect(rates[0].posts).toBe(1);
    // Aggregate -> no previous-month delta
    expect(rates[0].delta).toBe(0);
  });

  it('computes a previous-month delta for a single month', () => {
    const posts = [
      // Feb: eng 10 / views 1000 = 1.0%
      makePost({ platform_id: 'ig', post_month: 'February', post_date: '2026-02-01', metric_views: 1000, metric_likes: 10 }),
      // March: eng 30 / views 1000 = 3.0%
      makePost({ platform_id: 'ig', post_month: 'March', post_date: '2026-03-01', metric_views: 1000, metric_likes: 30 }),
    ];
    const rates = platformEngRates(posts, [], {
      year: '2026',
      month: 'March',
      platform: 'All',
      platforms: PLATFORMS,
    }, NOW);
    const ig = rates.find((r) => r.platform === 'Instagram')!;
    expect(ig.engRate).toBeCloseTo(3.0, 6);
    expect(ig.prevEngRate).toBeCloseTo(1.0, 6);
    expect(ig.delta).toBeCloseTo(2.0, 6);
  });
});

describe('platformPostCounts', () => {
  it('counts publish posts per platform plus an All total, ignoring platform filter', () => {
    const posts = [
      makePost({ platform_id: 'ig', post_month: 'March', status: 'Publish' }),
      makePost({ platform_id: 'ig', post_month: 'March', status: 'Publish' }),
      makePost({ platform_id: 'yt', post_month: 'March', status: 'Publish' }),
      makePost({ platform_id: 'yt', post_month: 'March', status: 'Planned' }),
    ];
    const counts = platformPostCounts(posts, {
      year: '2026',
      month: 'Full Year',
      platforms: PLATFORMS,
    }, NOW);
    expect(counts.All).toBe(3);
    expect(counts.Instagram).toBe(2);
    expect(counts.YouTube).toBe(1);
  });
});
