/**
 * Engagement trend line chart (prototype ~675-789). Hand-rolled SVG (no chart
 * lib): a dashed gridded plot with one polyline per active metric, an area fill
 * under the first series, HTML point markers with value labels + hover tooltips,
 * and a month axis. A toggle row drives `filterStore.activeMetrics` via
 * `toggleMetric` (the store keeps ≥1 metric active).
 */
import { METRICS, METRIC_COLORS, METRIC_LABELS, type Metric } from '@/lib/constants';
import { formatNum, abbreviateNum } from '@/lib/format';
import { useFilterStore } from '@/stores/filterStore';
import type { ChartPoint } from './metrics';

interface TrendChartProps {
  chartData: ChartPoint[];
  year: string;
}

export function TrendChart({ chartData, year }: TrendChartProps) {
  const activeMetrics = useFilterStore((s) => s.activeMetrics);
  const toggleMetric = useFilterStore((s) => s.toggleMetric);

  // Y-axis scale: max active value across all months, headroomed by 25%.
  let maxChartVal = 10;
  for (const d of chartData) {
    for (const m of activeMetrics) {
      const v = d.metrics[m as keyof ChartPoint['metrics']] ?? 0;
      if (v > maxChartVal) maxChartVal = v;
    }
  }
  maxChartVal *= 1.25;

  const getX = (index: number) => (index / 11) * 100;
  const getY = (val: number) => 100 - (val / maxChartVal) * 100;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-[#E5E5EA]/50 p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h3 className="text-[18px] font-semibold text-[#1C1C1E] tracking-tight">
            Engagement Performance
          </h3>
          <p className="text-[12px] text-[#8E8E93] mt-1 font-medium">
            Trends over {year}
          </p>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto overflow-x-auto hide-scrollbar">
          <div className="flex bg-[#F4F7F9] p-1 rounded-xl flex-nowrap">
            {METRICS.map((m: Metric) => {
              const isActive = activeMetrics.includes(m);
              return (
                <label
                  key={m}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer select-none ${
                    isActive
                      ? 'bg-white text-[#1C1C1E] shadow-sm'
                      : 'text-[#8E8E93] hover:text-[#1C1C1E]'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={isActive}
                    onChange={() => toggleMetric(m)}
                    aria-label={METRIC_LABELS[m]}
                  />
                  <div
                    className="w-2.5 h-2.5 rounded-[3px] transition-colors"
                    style={{
                      backgroundColor: isActive ? METRIC_COLORS[m] : '#C6C6C8',
                    }}
                  />
                  {METRIC_LABELS[m]}
                </label>
              );
            })}
          </div>
        </div>
      </div>

      <div className="w-full h-80 relative mt-6">
        <div className="absolute inset-0 px-4 pt-8 pb-10">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible absolute inset-0 z-0"
          >
            <defs>
              {activeMetrics.map((m) => (
                <linearGradient
                  key={`grad-${m}`}
                  id={`grad-${m}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor={METRIC_COLORS[m as Metric]}
                    stopOpacity="0.25"
                  />
                  <stop
                    offset="100%"
                    stopColor={METRIC_COLORS[m as Metric]}
                    stopOpacity="0"
                  />
                </linearGradient>
              ))}
            </defs>

            {[0, 25, 50, 75, 100].map((line) => (
              <line
                key={`grid-${line}`}
                x1="0"
                y1={line}
                x2="100"
                y2={line}
                stroke="#E5E5EA"
                strokeWidth="1.5px"
                strokeDasharray="6 6"
                vectorEffect="non-scaling-stroke"
              />
            ))}

            {activeMetrics.map((m, mIdx) => {
              const color = METRIC_COLORS[m as Metric];
              const pts = chartData
                .map(
                  (d, i) =>
                    `${getX(i)},${getY(
                      d.metrics[m as keyof ChartPoint['metrics']] || 0
                    )}`
                )
                .join(' ');
              const areaPts = `0,100 ${pts} 100,100`;

              return (
                <g key={`series-${m}`}>
                  {mIdx === 0 && (
                    <polygon
                      points={areaPts}
                      fill={`url(#grad-${m})`}
                      opacity={0.8}
                    />
                  )}
                  <polyline
                    fill="none"
                    stroke={color}
                    strokeWidth="2.5px"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pts}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}
          </svg>

          <div className="absolute inset-0 z-10 pointer-events-none">
            {activeMetrics.map((m) => {
              const color = METRIC_COLORS[m as Metric];
              return chartData.map((d, i) => {
                const val = d.metrics[m as keyof ChartPoint['metrics']] || 0;
                const cx = getX(i);
                const cy = getY(val);

                return (
                  <div
                    key={`pt-html-${m}-${i}`}
                    className="absolute group cursor-pointer pointer-events-auto"
                    style={{
                      left: `${cx}%`,
                      top: `${cy}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <div
                      className="w-[10px] h-[10px] bg-white rounded-full border-[2.5px] transition-all duration-200 group-hover:scale-150"
                      style={{
                        borderColor: color,
                        boxShadow: `0 0 6px ${color}40`,
                      }}
                    />

                    {val > 0 && (
                      <div
                        className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 text-[10px] font-medium"
                        style={{ color }}
                      >
                        {abbreviateNum(val)}
                      </div>
                    )}

                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none flex flex-col items-center z-50">
                      <div className="absolute bottom-full mb-5 bg-[#1C1C1E] text-white px-3 py-2 rounded-xl shadow-xl min-w-[140px] text-center -translate-x-1/2 left-1/2">
                        <p className="text-[11px] font-medium text-[#8E8E93] mb-1">
                          {d.month} - {METRIC_LABELS[m as Metric]}
                        </p>
                        <p
                          className="text-[16px] font-semibold"
                          style={{ color }}
                        >
                          {formatNum(val)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              });
            })}
          </div>

          <div className="absolute bottom-[-16px] left-0 right-0 flex justify-between px-0 pointer-events-none">
            {chartData.map((d, i) => (
              <span
                key={d.month}
                className="text-[12px] font-medium text-[#8E8E93] w-12 text-center absolute -translate-x-1/2"
                style={{ left: `${getX(i)}%` }}
              >
                {d.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
