# AGENTS.md — `src/features/dashboard`

**Purpose:** Read-only analytics dashboard. All metric math is PURE in `metrics.ts`; the components are presentation + plumbing only. Ported from `docs/prototype.html` `Dashboard` (~322-878).

## Files
- `metrics.ts` — pure functions: `calcMetrics`, `getGrowth`, `buildChartData`, `platformEngRates`, `platformPostCounts`, `previousMonth`, `ytdMonths`, `isAggregatePeriod`. No React/DB.
- `DashboardPage.tsx` — `export function DashboardPage()`. Reads `usePlannerPosts` / `usePlatforms` / `useFollowers(year)` + `filterStore`; renders header/period+year selects, slicer, KPIs, trend, channel charts.
- `PlatformSlicer.tsx` — "Slicer Platform" card; drives `filterStore.platform` (by platform NAME) with publish-post badges.
- `KpiCards.tsx` — 4 KPI cards + `GrowthBadge` (suppressed in aggregate periods).
- `TrendChart.tsx` — hand-rolled SVG line chart + metric toggle row (`activeMetrics`/`toggleMetric`).
- `ChannelCharts.tsx` — SVG donut ("Posts per Channel") + eng-rate bar list.

## Data flow
`usePlannerPosts()` (ALL workspace posts) + `useFollowers(year).tracking` + `usePlatforms()` → filtered/aggregated in `metrics.ts` against `filterStore` (`year`/`month`/`platform`/`activeMetrics`). No writes; read-only module.

DB column mapping (prototype → DB): `views→metric_views`, `likes→metric_likes`, `comment→metric_comments`, `repost→metric_reposts`, `saved→metric_saved`, `date→post_date`, `month→post_month`, `platform→` name resolved from `platform_id` via the platforms list. Year = `post_date.split('-')[0]`. The store's `platform` is a NAME ('All' or a platform name).

## Key formulas / invariants
- **Publish-only:** only `status === 'Publish'` posts count toward ANY metric or count.
- `engagement = likes + reposts + comments + saved`.
- `engRate = views > 0 ? (engagement / views) * 100 : 0` (views 0 → rate 0, no divide-by-zero).
- `getGrowth(curr, prev)`: no prev / prev 0 → `100` when `curr > 0`, else `0`; otherwise `((curr-prev)/prev)*100`.
- **Aggregate vs month:** Full Year and `Year-To-Date (YTD)` are "aggregate" — growth badges are suppressed and there is no previous-month delta. A single month compares against the previous calendar month (`previousMonth`; January → none).
- **YTD** = `MONTHS[0..currentMonth]` (inclusive), from `new Date()` (injectable via `now` param in pure fns for tests).
- **Follower "latest non-zero" rule:** aggregate periods sum, per platform, the LATEST non-zero monthly `actual_followers` (scanning MONTHS order). A single month reads that month's actual directly (or 0). When platform === 'All', followers sum across all platforms.
- `buildChartData` always returns 12 points (Jan..Dec) in MONTHS order; empty months are zeroed with tooltip `'No Posts'`. Trend Y-scale = max active value × 1.25 (floor 10).
- `platformEngRates` returns one row per platform, sorted by `engRate` desc; `delta` = current − previous-month rate (0 in aggregate).

## Edge cases & gotchas
- Unknown `platform_id` (e.g. a deleted platform) resolves to the id string and won't match a slicer name — its posts drop out of per-platform views but still count in 'All'.
- `platformPostCounts` ignores the platform filter (counts are always per-platform across the period) so badges stay stable as you slice.
- `filterStore.toggleMetric` keeps ≥1 metric active — TrendChart never renders zero series.

## Test entry points
- `metrics.test.ts` — publish-only filtering, engagement/engRate fixtures, `getGrowth` edge cases, `buildChartData` per-month sums, `platformEngRates` sort/aggregate, YTD vs Full Year vs single month, follower latest-non-zero.
- `DashboardPage.test.tsx` — renders KPI values from a mocked `usePlannerPosts` fixture; slicer filters the visualizations; growth badges hidden for Full Year, shown for a specific month.
