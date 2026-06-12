import { usePlatforms } from '@/features/data/hooks/usePlatforms';
import {
  useFollowers,
  useSetTarget,
  useSetMonthlyActual,
} from '@/features/data/hooks/useFollowers';
import { MONTHS } from '@/lib/constants';

const BRAND_PRIMARY = '#0B4A7B';

export interface FollowersTrackerTableProps {
  year: string;
}

/**
 * Followers tracker table. Reproduces the prototype `Setup` tracker
 * (docs/prototype.html ~1830-1870): sticky first column, a "Target {year}"
 * column then the 12 abbreviated months. Targets persist via `useSetTarget`,
 * monthly actuals via `useSetMonthlyActual`. Values persist on blur.
 */
export function FollowersTrackerTable({ year }: FollowersTrackerTableProps) {
  const { data: platforms = [] } = usePlatforms();
  const numericYear = Number(year);
  const { targets, tracking } = useFollowers(numericYear);
  const setTarget = useSetTarget();
  const setMonthlyActual = useSetMonthlyActual();

  const targetFor = (platformId: string): number =>
    targets.find((t) => t.platform_id === platformId)?.target ?? 0;

  const actualFor = (platformId: string, month: string): number =>
    tracking.find(
      (t) => t.platform_id === platformId && t.month === month
    )?.actual_followers ?? 0;

  const persistTarget = (platformId: string, raw: string) => {
    setTarget.mutate({
      platformId,
      year: numericYear,
      target: Number(raw) || 0,
    });
  };

  const persistActual = (platformId: string, month: string, raw: string) => {
    setMonthlyActual.mutate({
      platformId,
      year: numericYear,
      month,
      actual: Number(raw) || 0,
    });
  };

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[#E5E5EA] overflow-hidden relative">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left whitespace-nowrap min-w-[1200px]">
          <thead className="bg-[#F4F7F9] text-[#8E8E93] text-[11px] uppercase tracking-widest font-medium border-b border-[#E5E5EA]">
            <tr>
              <th className="px-5 py-4 sticky left-0 bg-[#F4F7F9] z-10 shadow-[1px_0_0_#E5E5EA]">
                Channel
              </th>
              <th className="px-5 py-4 text-center border-r border-[#E5E5EA]">
                Target {year}
              </th>
              {MONTHS.map((m) => (
                <th key={m} className="px-5 py-4 text-center">
                  {m.substring(0, 3)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5EA]">
            {platforms.map((p) => (
              <tr
                key={p.id}
                className="hover:bg-[#F4F7F9] transition-colors bg-white"
              >
                <td className="px-5 py-3 text-[14px] font-medium text-[#1C1C1E] sticky left-0 bg-white shadow-[1px_0_0_#E5E5EA] z-10">
                  {p.name}
                </td>
                <td className="px-5 py-3 border-r border-[#E5E5EA]">
                  <input
                    type="number"
                    aria-label={`Target for ${p.name}`}
                    defaultValue={targetFor(p.id)}
                    key={`target-${p.id}-${targetFor(p.id)}`}
                    onBlur={(e) => persistTarget(p.id, e.target.value)}
                    className="w-full min-w-[80px] text-center bg-transparent outline-none focus:bg-[#EBF3FA] rounded-md px-2 py-1.5 text-[14px] font-medium"
                    style={{ color: BRAND_PRIMARY }}
                  />
                </td>
                {MONTHS.map((m) => (
                  <td key={m} className="px-5 py-3">
                    <input
                      type="number"
                      aria-label={`${m} actual for ${p.name}`}
                      defaultValue={actualFor(p.id, m)}
                      key={`actual-${p.id}-${m}-${actualFor(p.id, m)}`}
                      onBlur={(e) => persistActual(p.id, m, e.target.value)}
                      className="w-full min-w-[70px] text-center bg-transparent outline-none focus:bg-[#F4F7F9] rounded-md px-2 py-1.5 text-[14px] font-medium text-[#1C1C1E]"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default FollowersTrackerTable;
