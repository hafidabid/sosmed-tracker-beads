/**
 * KPI metric cards (prototype ~628-673): Total Engagement, Follower Growth,
 * Impressions, Engagement Rate. Each shows a month-over-month GrowthBadge that
 * is HIDDEN in aggregate periods (Full Year / YTD).
 */
import { Activity, Users, Eye, BarChart2, TrendingUp, TrendingDown } from 'lucide-react';
import { formatNum } from '@/lib/format';
import type { MetricTotals } from './metrics';

interface GrowthBadgeProps {
  value: number;
  isAggregate: boolean;
  /** Render the raw value via toLocaleString instead of a percentage. */
  isAbsolute?: boolean;
  /** Append "vs last month" (percentage badges only). */
  isPercent?: boolean;
}

/** MoM growth pill. Returns null in aggregate periods (badge suppressed). */
function GrowthBadge({
  value,
  isAggregate,
  isAbsolute = false,
  isPercent = true,
}: GrowthBadgeProps) {
  if (isAggregate) return null;

  if (value === 0) {
    return (
      <span className="text-[11px] font-medium text-[#8E8E93] bg-[#E5E5EA] px-1.5 py-0.5 rounded ml-2 mt-1">
        No change
      </span>
    );
  }

  const isPositive = value >= 0;
  const colorClass = isPositive ? 'text-[#00B06B]' : 'text-[#FF3B30]';
  const bgClass = isPositive ? 'bg-[#E1F3EA]' : 'bg-[#FFECEB]';
  const Icon = isPositive ? TrendingUp : TrendingDown;
  const displayVal = isAbsolute
    ? value.toLocaleString()
    : Math.abs(value).toFixed(1) + '%';

  return (
    <span
      className={`flex items-center gap-0.5 text-[11px] font-medium px-1.5 py-0.5 rounded ${colorClass} ${bgClass} ml-2 mt-1 whitespace-nowrap shrink-0`}
    >
      <Icon size={12} strokeWidth={2.5} />
      {isPositive ? '+' : ''}
      {displayVal} {isPercent && !isAbsolute ? 'vs last month' : ''}
    </span>
  );
}

export interface GrowthData {
  engagement: number;
  followers: number;
  followerPct: number;
  views: number;
  engRate: number;
}

interface KpiCardsProps {
  metrics: MetricTotals;
  growth: GrowthData;
  isAggregate: boolean;
}

export function KpiCards({ metrics, growth, isAggregate }: KpiCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Engagement */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#E5E5EA]/50 flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center gap-2 mb-3 text-[#8E8E93]">
          <div className="p-1.5 bg-[#F4F7F9] rounded-lg">
            <Activity size={16} />
          </div>
          <span className="text-[13px] font-medium">Total Engagement</span>
        </div>
        <div className="flex flex-wrap items-end gap-1">
          <h2 className="text-[28px] font-semibold text-[#1C1C1E] tracking-tight leading-none">
            {formatNum(metrics.engagement)}
          </h2>
          <GrowthBadge value={growth.engagement} isAggregate={isAggregate} />
        </div>
      </div>

      {/* Follower Growth */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#E5E5EA]/50 flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center gap-2 mb-3 text-[#8E8E93]">
          <div className="p-1.5 bg-[#F4F7F9] rounded-lg">
            <Users size={16} />
          </div>
          <span className="text-[13px] font-medium">Follower Growth</span>
        </div>
        <div className="flex flex-wrap items-end gap-1">
          <h2 className="text-[28px] font-semibold text-[#1C1C1E] tracking-tight leading-none">
            +{formatNum(growth.followers > 0 ? growth.followers : 0)}
          </h2>
          <GrowthBadge value={growth.followerPct} isAggregate={isAggregate} />
        </div>
      </div>

      {/* Impressions */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#E5E5EA]/50 flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center gap-2 mb-3 text-[#8E8E93]">
          <div className="p-1.5 bg-[#F4F7F9] rounded-lg">
            <Eye size={16} />
          </div>
          <span className="text-[13px] font-medium">Impressions</span>
        </div>
        <div className="flex flex-wrap items-end gap-1">
          <h2 className="text-[28px] font-semibold text-[#1C1C1E] tracking-tight leading-none">
            {formatNum(metrics.views)}
          </h2>
          <GrowthBadge value={growth.views} isAggregate={isAggregate} />
        </div>
      </div>

      {/* Engagement Rate */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-[#E5E5EA]/50 flex flex-col justify-between min-h-[120px]">
        <div className="flex items-center gap-2 mb-3 text-[#8E8E93]">
          <div className="p-1.5 bg-[#F4F7F9] rounded-lg">
            <BarChart2 size={16} />
          </div>
          <span className="text-[13px] font-medium">Engagement Rate</span>
        </div>
        <div className="flex flex-wrap items-end gap-1">
          <h2 className="text-[28px] font-semibold text-[#1C1C1E] tracking-tight leading-none">
            {metrics.engRate.toFixed(1)}%
          </h2>
          <GrowthBadge
            value={growth.engRate}
            isAggregate={isAggregate}
            isAbsolute
            isPercent
          />
        </div>
      </div>
    </div>
  );
}
