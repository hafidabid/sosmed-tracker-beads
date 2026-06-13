/**
 * Dashboard module — read-only social-media analytics (prototype `Dashboard`,
 * docs/prototype.html ~322-878). Wires the shared data hooks + filterStore into
 * the slicer, KPI cards, trend chart and channel charts. ALL math lives in the
 * pure `metrics.ts`; this file is presentation + data plumbing only.
 *
 * Period (Full Year / YTD / month) + year drive the period; the PlatformSlicer
 * drives the platform. Only 'Publish' posts count toward every metric.
 */
import { useMemo } from "react";
import { MONTHS, YEARS } from "@/lib/constants";
import { usePlannerPosts } from "@/features/data/hooks/usePlannerPosts";
import { usePlatforms } from "@/features/data/hooks/usePlatforms";
import { useFollowers } from "@/features/data/hooks/useFollowers";
import { useFilterStore } from "@/stores/filterStore";
import {
  calcMetrics,
  buildChartData,
  platformEngRates,
  platformPostCounts,
  getGrowth,
  previousMonth,
  isAggregatePeriod,
  YTD_LABEL,
  type PlatformLike,
} from "./metrics";
import { PlatformSlicer } from "./PlatformSlicer";
import { KpiCards, type GrowthData } from "./KpiCards";
import { TrendChart } from "./TrendChart";
import { ChannelCharts } from "./ChannelCharts";

export function DashboardPage() {
  const year = useFilterStore((s) => s.year);
  const month = useFilterStore((s) => s.month);
  const platform = useFilterStore((s) => s.platform);
  const setYear = useFilterStore((s) => s.setYear);
  const setMonth = useFilterStore((s) => s.setMonth);

  const postsQuery = usePlannerPosts();
  const platformsQuery = usePlatforms();
  const { tracking } = useFollowers(Number(year));

  const posts = useMemo(() => postsQuery.data ?? [], [postsQuery.data]);
  const platforms: PlatformLike[] = useMemo(
    () => platformsQuery.data ?? [],
    [platformsQuery.data],
  );

  const isAggregate = isAggregatePeriod(month);
  const filters = { year, month, platform, platforms };

  const currentMetrics = useMemo(
    () => calcMetrics(posts, tracking, filters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [posts, tracking, platforms, year, month, platform],
  );

  const prevMonth = previousMonth(month);
  const prevMetrics = useMemo(
    () =>
      !isAggregate && prevMonth
        ? calcMetrics(posts, tracking, { ...filters, month: prevMonth })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [posts, tracking, platforms, year, month, platform, isAggregate, prevMonth],
  );

  const growth: GrowthData = {
    engagement: getGrowth(currentMetrics.engagement, prevMetrics?.engagement),
    followers: currentMetrics.followers - (prevMetrics?.followers ?? 0),
    followerPct: getGrowth(currentMetrics.followers, prevMetrics?.followers),
    views: getGrowth(currentMetrics.views, prevMetrics?.views),
    engRate: currentMetrics.engRate - (prevMetrics?.engRate ?? 0),
  };

  const counts = useMemo(
    () => platformPostCounts(posts, { year, month, platforms }),
    [posts, year, month, platforms],
  );

  const chartData = useMemo(
    () => buildChartData(posts, filters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [posts, platforms, year, month, platform],
  );

  const engRates = useMemo(
    () => platformEngRates(posts, tracking, filters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [posts, tracking, platforms, year, month],
  );

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto pb-12">
      {/* HEADER + PERIOD/YEAR FILTERS */}
      <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4 pb-1 border-b border-[#E5E5EA]">
        <div>
          <h1 className="text-[34px] leading-tight font-semibold tracking-tight text-[#000000]">
            Dashboard TEST TEST DIGANTI
          </h1>
          <p className="text-[14px] text-[#8E8E93] font-medium mt-1">
            Social Media Analytics &amp; Slicer Platform
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-start lg:self-center">
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-[#8E8E93] uppercase tracking-wider mb-1">
              Periode
            </span>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              aria-label="Period"
              className="bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[13px] font-medium text-[#1C1C1E] outline-none cursor-pointer hover:bg-[#F4F7F9] transition-colors"
            >
              <option value="Full Year">Full Year</option>
              <option value={YTD_LABEL}>{YTD_LABEL}</option>
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-[#8E8E93] uppercase tracking-wider mb-1">
              Tahun
            </span>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              aria-label="Year"
              className="bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[13px] font-medium text-[#1C1C1E] outline-none cursor-pointer hover:bg-[#F4F7F9] transition-colors"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <PlatformSlicer platforms={platforms} counts={counts} />

      <KpiCards
        metrics={currentMetrics}
        growth={growth}
        isAggregate={isAggregate}
      />

      <TrendChart chartData={chartData} year={year} />

      <ChannelCharts stats={engRates} isAggregate={isAggregate} month={month} />
    </div>
  );
}
