/**
 * Channel breakdown charts (prototype ~791-875):
 *  - "Posts per Channel" — a hand-rolled SVG donut (stroke-dasharray segments)
 *    with the total in the center and a legend.
 *  - "Engagement Rate by Channel" — a horizontal bar list, each bar scaled to
 *    the max rate, with a MoM delta pill shown only outside aggregate periods.
 */
import { BarChart2 } from 'lucide-react';
import { getPlatformStyle } from '@/lib/platform-style';
import type { PlatformEngRate } from './metrics';

const SUCCESS_BG = '#E1F3EA';
const DANGER_BG = '#FFECEB';

interface ChannelChartsProps {
  stats: PlatformEngRate[];
  isAggregate: boolean;
  /** Period label, used in the bars subtitle for aggregate views. */
  month: string;
}

export function ChannelCharts({ stats, isAggregate, month }: ChannelChartsProps) {
  const totalPiePosts = stats.reduce((sum, s) => sum + s.posts, 0);
  const maxEngRate = Math.max(...stats.map((p) => p.engRate), 10);

  let pieCumulativePercent = 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* POSTS PER CHANNEL — DONUT */}
      <div className="bg-white p-6 rounded-[24px] shadow-sm border border-[#E5E5EA]/50">
        <h3 className="text-[18px] font-semibold tracking-tight text-[#000000] mb-8">
          Posts per Channel
        </h3>
        <div className="flex flex-col items-center gap-8">
          <div className="relative w-40 h-40 drop-shadow-sm">
            {totalPiePosts > 0 ? (
              <svg
                viewBox="0 0 42 42"
                className="w-full h-full transform -rotate-90"
              >
                {stats.map((stat) => {
                  if (stat.posts === 0) return null;
                  const style = getPlatformStyle(stat.platform);
                  const percent = (stat.posts / totalPiePosts) * 100;
                  const dashArray = `${percent} ${100 - percent}`;
                  const offset = 100 - pieCumulativePercent;
                  pieCumulativePercent += percent;
                  return (
                    <circle
                      key={stat.platform}
                      cx="21"
                      cy="21"
                      r="15.91549430918954"
                      fill="transparent"
                      stroke={style.color}
                      strokeWidth="6"
                      strokeDasharray={dashArray}
                      strokeDashoffset={offset}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>
            ) : (
              <div className="w-full h-full rounded-full border-[6px] border-[#F2F2F7]" />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[28px] font-semibold tracking-tight">
                {totalPiePosts}
              </span>
              <span className="text-[13px] font-medium text-[#8E8E93] uppercase tracking-widest -mt-1">
                Posts
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-3 w-full">
            {stats.map((stat) => {
              const style = getPlatformStyle(stat.platform);
              return (
                <div
                  key={stat.platform}
                  className="flex items-center justify-between text-[15px]"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: style.color }}
                    />
                    <span className="text-[#1C1C1E] font-medium">
                      {stat.platform}
                    </span>
                  </div>
                  <span className="font-medium text-[#8E8E93]">
                    {stat.posts}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ENGAGEMENT RATE BY CHANNEL — BARS */}
      <div className="bg-white p-6 rounded-[24px] shadow-sm border border-[#E5E5EA]/50 lg:col-span-2 flex flex-col">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="text-[18px] font-semibold tracking-tight text-[#000000]">
              Engagement Rate by Channel
            </h3>
            <p className="text-[12px] text-[#8E8E93] mt-1 font-medium">
              {isAggregate
                ? `Average rate over ${month}`
                : 'Comparing current period vs previous month'}
            </p>
          </div>
          <div className="p-2 bg-[#F4F7F9] rounded-full text-[#8E8E93] hidden sm:flex">
            <BarChart2 size={18} />
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto pr-4 custom-scrollbar">
          {stats.map((stat) => {
            const style = getPlatformStyle(stat.platform);
            const Icon = style.icon;
            const percentage =
              maxEngRate > 0 ? (stat.engRate / maxEngRate) * 100 : 0;

            const isPositive = stat.delta >= 0;
            const deltaColor = isPositive
              ? 'text-[#00B06B]'
              : 'text-[#FF3B30]';
            const deltaIcon = isPositive ? '+' : '';

            return (
              <div key={stat.platform} className="w-full">
                <div className="flex justify-between items-center text-[14px] font-medium mb-2">
                  <span className="flex items-center gap-2 text-[#1C1C1E] shrink-0">
                    <Icon size={16} style={{ color: style.color }} />{' '}
                    {stat.platform}
                  </span>
                  <span className="text-[#1C1C1E] text-[14px] flex items-center gap-2 shrink-0 whitespace-nowrap">
                    {stat.engRate.toFixed(1)}%
                    {!isAggregate && (
                      <span
                        className={`${deltaColor} text-[11px] bg-opacity-10 px-1.5 py-0.5 rounded font-medium`}
                        style={{
                          backgroundColor: isPositive ? SUCCESS_BG : DANGER_BG,
                        }}
                      >
                        {deltaIcon}
                        {stat.delta.toFixed(1)}%
                      </span>
                    )}
                  </span>
                </div>
                <div className="w-full h-3.5 bg-[#F4F7F9] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: style.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
