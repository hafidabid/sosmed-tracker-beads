/**
 * PlannerRow — one inline-editable spreadsheet row for the Planner table (U8).
 *
 * Owns nothing heavy itself: it delegates local state + debounced persistence to
 * `usePlannerRow`, and renders the cells from that hook's optimistic `row`. Each
 * editable cell updates instantly (snappy) and persists 1000ms after the last
 * edit. `onBlur` flushes any pending edit so navigating away never drops a value.
 *
 * Column → field map (matches docs/prototype.html ~1368-1399):
 *   Day        → derived from post_date (read-only)
 *   Date       → post_date (re-derives post_month server-side)
 *   Platform   → platform_id (select from workspace platforms)
 *   Content    → theme
 *   References → reference_url
 *   Caption    → notes
 *   Goal       → goal
 *   Status     → status (the 4 non-Idea statuses)
 *   Impr       → metric_views
 *   Likes      → metric_likes
 *   Comm       → metric_comments
 *   Repost     → metric_reposts
 *   Saved      → metric_saved
 *   Total Eng  → computed (read-only)
 *   Rate       → computed (read-only)
 */
import { Trash2 } from 'lucide-react';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { Platform } from '@/features/data/queries/platforms';
import { getPlatformStyle } from '@/lib/platform-style';
import { GOALS, KANBAN_COLUMNS } from '@/lib/constants';
import { usePlannerRow } from './usePlannerRow';

/** The 4 planner statuses (Kanban columns minus the `Idea` bank). */
const STATUSES = KANBAN_COLUMNS.filter((c) => c !== 'Idea');

export interface PlannerRowProps {
  post: PlannerPost;
  platforms: Platform[];
  onDelete: (id: string) => void;
}

const CELL_INPUT =
  'w-full bg-transparent outline-none rounded-md px-2 py-1 text-[13px] font-medium';
const METRIC_INPUT =
  'w-full text-center bg-transparent outline-none focus:bg-[#F4F7F9] rounded-md px-1 py-1 text-[13px] font-medium';

export function PlannerRow({ post, platforms, onDelete }: PlannerRowProps) {
  const { row, day, engagement, engagementRate, setField, flush } =
    usePlannerRow(post);
  const style = getPlatformStyle(
    platforms.find((p) => p.id === row.platform_id)?.name
  );

  return (
    <tr className="hover:bg-[#F4F7F9] transition-colors bg-white">
      <td className="p-3 text-[#8E8E93] text-[11px] font-medium text-center uppercase">
        {day}
      </td>
      <td className="p-3">
        <input
          type="date"
          aria-label="Date"
          value={row.post_date}
          onChange={(e) => setField('post_date', e.target.value)}
          onBlur={flush}
          className={CELL_INPUT}
        />
      </td>
      <td className="p-3">
        <select
          aria-label="Platform"
          value={row.platform_id}
          onChange={(e) => setField('platform_id', e.target.value)}
          onBlur={flush}
          className={`w-full bg-transparent outline-none rounded-md px-2 py-1 text-[12px] font-medium appearance-none cursor-pointer ${style.text}`}
        >
          {platforms.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </td>
      <td className="p-3">
        <input
          type="text"
          aria-label="Content Theme"
          value={row.theme}
          onChange={(e) => setField('theme', e.target.value)}
          onBlur={flush}
          className={CELL_INPUT}
          placeholder="Title..."
        />
      </td>
      <td className="p-3">
        <input
          type="text"
          aria-label="References"
          value={row.reference_url ?? ''}
          onChange={(e) => setField('reference_url', e.target.value)}
          onBlur={flush}
          className="w-full bg-transparent outline-none rounded-md px-2 py-1 text-[13px] text-[#0B4A7B]"
          placeholder="Link"
        />
      </td>
      <td className="p-3">
        <input
          type="text"
          aria-label="Caption"
          value={row.notes ?? ''}
          onChange={(e) => setField('notes', e.target.value)}
          onBlur={flush}
          className="w-full bg-transparent outline-none rounded-md px-2 py-1 text-[13px]"
          placeholder="Draft..."
        />
      </td>
      <td className="p-3">
        <select
          aria-label="Goal"
          value={row.goal}
          onChange={(e) => setField('goal', e.target.value)}
          onBlur={flush}
          className="w-full bg-transparent outline-none rounded-md px-2 py-1 text-[12px] font-medium cursor-pointer"
        >
          {GOALS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </td>
      <td className="p-3">
        <select
          aria-label="Status"
          value={row.status}
          onChange={(e) => setField('status', e.target.value)}
          onBlur={flush}
          className="bg-transparent outline-none font-medium px-2 py-1 rounded-full text-[10px] uppercase tracking-wider appearance-none bg-[#E5E5EA] cursor-pointer"
        >
          {STATUSES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </td>
      <td className="p-3">
        <input
          type="number"
          aria-label="Impressions"
          value={row.metric_views}
          onChange={(e) => setField('metric_views', e.target.value)}
          onBlur={flush}
          className={METRIC_INPUT}
        />
      </td>
      <td className="p-3">
        <input
          type="number"
          aria-label="Likes"
          value={row.metric_likes}
          onChange={(e) => setField('metric_likes', e.target.value)}
          onBlur={flush}
          className={METRIC_INPUT}
        />
      </td>
      <td className="p-3">
        <input
          type="number"
          aria-label="Comments"
          value={row.metric_comments}
          onChange={(e) => setField('metric_comments', e.target.value)}
          onBlur={flush}
          className={METRIC_INPUT}
        />
      </td>
      <td className="p-3">
        <input
          type="number"
          aria-label="Reposts"
          value={row.metric_reposts}
          onChange={(e) => setField('metric_reposts', e.target.value)}
          onBlur={flush}
          className={METRIC_INPUT}
        />
      </td>
      <td className="p-3">
        <input
          type="number"
          aria-label="Saved"
          value={row.metric_saved}
          onChange={(e) => setField('metric_saved', e.target.value)}
          onBlur={flush}
          className="w-full text-center bg-transparent outline-none focus:bg-[#FFF9D6] rounded-md px-1 py-1 text-[13px] font-medium"
        />
      </td>
      <td className="p-3 text-center font-semibold text-[#000000] text-[13px]">
        {engagement}
      </td>
      <td className="p-3 text-center font-semibold text-[13px] text-[#0B4A7B]">
        {engagementRate}
      </td>
      <td className="p-3 text-center">
        <button
          type="button"
          aria-label="Delete row"
          onClick={() => onDelete(row.id)}
          className="text-[#FF3B30] hover:bg-[#FF3B30]/10 p-1.5 rounded-lg transition-colors"
        >
          <Trash2 size={16} />
        </button>
      </td>
    </tr>
  );
}

export default PlannerRow;
