import * as React from 'react';
import { Plus } from 'lucide-react';

import { useFilterStore } from '@/stores/filterStore';
import { MONTHS, YEARS } from '@/lib/constants';
import { usePlannerPosts } from '@/features/data/hooks/usePlannerPosts';
import { usePlatforms } from '@/features/data/hooks/usePlatforms';
import { MonthGrid } from './MonthGrid';
import { AddContentModal } from './AddContentModal';

/** Months up to and including the current month — the "Year-To-Date" window. */
const CURRENT_MONTH_INDEX = new Date().getMonth();
const YTD_MONTHS: readonly string[] = MONTHS.slice(0, CURRENT_MONTH_INDEX + 1);

const SELECT_CLASS =
  'bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[14px] font-medium outline-none cursor-pointer text-[#0B4A7B]';

/**
 * Resolve the selected period to the ordered list of month names to render:
 * `Full Year` → all 12, `Year-To-Date (YTD)` → months up to now, otherwise the
 * single chosen month. Exported for unit tests.
 */
export function monthsForPeriod(month: string): string[] {
  if (month === 'Full Year') return [...MONTHS];
  if (month === 'Year-To-Date (YTD)') return [...YTD_MONTHS];
  return [month];
}

/** Today as a `YYYY-MM-DD` string (the mobile FAB's default add date). */
function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Calendar module: renders one {@link MonthGrid} per month in the filterStore's
 * selected period, each cell showing its planner posts as platform chips. The
 * per-day "+" (and a mobile FAB) opens {@link AddContentModal} to schedule a
 * post on that date.
 *
 * Reproduces the prototype `Calendar` component (docs/prototype.html ~1427).
 */
export function CalendarPage() {
  const { year, month, setYear, setMonth } = useFilterStore();

  const postsQuery = usePlannerPosts();
  const platformsQuery = usePlatforms();
  const posts = postsQuery.data ?? [];
  const platforms = platformsQuery.data ?? [];

  const [modalOpen, setModalOpen] = React.useState(false);
  const [modalDate, setModalDate] = React.useState(todayISO);

  const yearNum = Number(year);
  const months = React.useMemo(() => monthsForPeriod(month), [month]);

  // Only this year's posts can land in any of the rendered grids.
  const yearPosts = React.useMemo(
    () => posts.filter((p) => String(p.post_date ?? '').split('-')[0] === year),
    [posts, year]
  );

  const openAdd = (dateStr: string) => {
    setModalDate(dateStr);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6 h-full flex flex-col pb-10 relative">
      <div className="flex justify-between items-end">
        <div className="flex gap-2">
          <select
            aria-label="Month filter"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className={SELECT_CLASS}
          >
            <option value="Full Year">Full Year</option>
            <option value="Year-To-Date (YTD)">Year-To-Date (YTD)</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            aria-label="Year filter"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className={SELECT_CLASS}
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-[24px] shadow-sm p-6 overflow-y-auto flex-1 custom-scrollbar border border-[#E5E5EA]">
        <div className="space-y-12">
          {months.map((m) => (
            <MonthGrid
              key={m}
              year={yearNum}
              month={m}
              posts={yearPosts}
              platforms={platforms}
              onAddDay={openAdd}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        aria-label="Add content"
        onClick={() => openAdd(todayISO())}
        className="md:hidden fixed bottom-[76px] right-4 w-14 h-14 rounded-full shadow-[0_4px_12px_rgba(11,74,123,0.3)] flex items-center justify-center text-white z-40 transition-transform active:scale-95 bg-brand"
      >
        <Plus size={26} strokeWidth={2.5} />
      </button>

      <AddContentModal
        open={modalOpen}
        initialDate={modalDate}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}

export default CalendarPage;
