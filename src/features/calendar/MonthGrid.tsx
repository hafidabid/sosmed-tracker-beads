import { Plus } from 'lucide-react';

import { DAYS, MONTHS } from '@/lib/constants';
import { getPlatformStyle } from '@/lib/platform-style';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { Platform } from '@/features/data/queries/platforms';

/** One day cell descriptor: the day-of-month number and its `YYYY-MM-DD` key. */
export interface MonthDay {
  day: number;
  dateStr: string;
}

/** Result of {@link buildMonthDays}: the cells plus leading weekday padding. */
export interface MonthDays {
  days: MonthDay[];
  /** Number of empty leading cells so day 1 lands under its weekday. */
  padding: number;
}

/**
 * PURE month-grid math. Returns every day of `monthIndex` (0-based) in `year`
 * as `{ day, dateStr }`, plus the leading `padding` count (the weekday index of
 * the 1st, Sun=0). Date strings are built by string padding — no timezone drift.
 *
 * Ported from the prototype `generateDaysForMonth` (docs/prototype.html ~1433).
 */
export function buildMonthDays(year: number, monthIndex: number): MonthDays {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const mm = String(monthIndex + 1).padStart(2, '0');

  const days: MonthDay[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    days.push({
      day: d,
      dateStr: `${year}-${mm}-${String(d).padStart(2, '0')}`,
    });
  }

  const padding = new Date(year, monthIndex, 1).getDay();
  return { days, padding };
}

export interface MonthGridProps {
  year: number;
  /** Month name from `MONTHS` (e.g. `'March'`). */
  month: string;
  posts: PlannerPost[];
  /** Called with the cell's `YYYY-MM-DD` when its "+" is clicked. */
  onAddDay: (dateStr: string) => void;
  /**
   * Optional platform list used to resolve a post's `platform_id` (a UUID) to a
   * human name for the chip color + label. Without it, chips fall back to the
   * neutral style and the raw id prefix.
   */
  platforms?: Platform[];
}

/**
 * Renders a single month as a 7-column grid: a weekday header row, leading
 * padding cells, then one cell per day. Each cell lists the planner posts whose
 * `post_date` matches that day as platform-colored chips; a day with posts gets
 * a filled date badge, and every day exposes a "+" to add content on that date.
 *
 * Reproduces the prototype `Calendar` month block (docs/prototype.html ~1494).
 */
export function MonthGrid({
  year,
  month,
  posts,
  onAddDay,
  platforms = [],
}: MonthGridProps) {
  const monthIndex = MONTHS.indexOf(month as (typeof MONTHS)[number]);
  const { days, padding } = buildMonthDays(year, monthIndex);

  const nameById = new Map(platforms.map((p) => [p.id, p.name]));

  // Index posts by exact date string for O(1) per-cell lookup.
  const byDate = new Map<string, PlannerPost[]>();
  for (const post of posts) {
    const key = String(post.post_date ?? '');
    const bucket = byDate.get(key);
    if (bucket) bucket.push(post);
    else byDate.set(key, [post]);
  }

  return (
    <div className="space-y-4">
      <h3 className="text-[18px] font-medium tracking-tight text-[#0B4A7B]">
        {month} {year}
      </h3>
      <div className="grid grid-cols-7 gap-px bg-[#E5E5EA] min-w-[800px] border border-[#E5E5EA] rounded-[16px] overflow-hidden">
        {DAYS.map((day) => (
          <div
            key={day}
            className="bg-[#F4F7F9] p-3 text-center font-medium text-[#8E8E93] text-[11px] uppercase tracking-widest"
          >
            {day}
          </div>
        ))}

        {Array.from({ length: padding }).map((_, idx) => (
          <div key={`pad-${idx}`} className="bg-white min-h-[120px] p-2" />
        ))}

        {days.map(({ day, dateStr }) => {
          const contents = byDate.get(dateStr) ?? [];
          return (
            <div
              key={dateStr}
              className="bg-white min-h-[120px] p-2 hover:bg-[#F4F7F9] transition-colors relative group flex flex-col border-t border-[#E5E5EA]"
            >
              <div className="flex justify-between items-start mb-2">
                <span
                  className={`font-medium text-[14px] inline-flex items-center justify-center w-7 h-7 rounded-full ${
                    contents.length > 0
                      ? 'bg-black text-white'
                      : 'text-[#1C1C1E]'
                  }`}
                >
                  {day}
                </span>
                <button
                  type="button"
                  aria-label={`Add content on ${dateStr}`}
                  onClick={() => onAddDay(dateStr)}
                  className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1 rounded-full text-[#0B4A7B] bg-brand-light"
                >
                  <Plus size={14} />
                </button>
              </div>
              <div className="space-y-2 flex-1 overflow-y-auto custom-scrollbar">
                {contents.map((c) => {
                  const platformName =
                    nameById.get(c.platform_id) ?? c.platform_id;
                  const style = getPlatformStyle(platformName);
                  return (
                    <div
                      key={c.id}
                      className={`text-[11px] p-2 rounded-lg truncate font-medium border border-transparent hover:border-current ${style.bg} ${style.text}`}
                      title={c.theme}
                    >
                      <span className="font-medium opacity-80 mr-1">
                        {String(platformName || '').substring(0, 2)}
                      </span>{' '}
                      {c.theme}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MonthGrid;
