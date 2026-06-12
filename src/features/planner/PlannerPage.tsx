/**
 * PlannerPage — the spreadsheet-style content planner (Unit U8).
 *
 * Reproduces docs/prototype.html `Planner` (~1147-1425) on the production data
 * layer, EXCEPT the Excel template/import/export buttons — those are Unit U9 and
 * plug into the `[data-toolbar]` slot marked below.
 *
 * Data flow:
 *   - `usePlannerPosts()` returns ALL posts for the workspace; we filter locally
 *     by the filterStore's year + month (Full Year / YTD / specific month) and
 *     sort by date ascending.
 *   - Each row owns its own optimistic state + 1000ms debounced persist
 *     (`PlannerRow` → `usePlannerRow`).
 *   - Add row: `useAddPlannerPost` with sane defaults. Delete row: ConfirmDialog
 *     then `useDeletePlannerPost`.
 */
import * as React from 'react';
import { Plus, FileSpreadsheet, Upload, Download } from 'lucide-react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useToast } from '@/components/ui/toast';
import { usePlatforms } from '@/features/data/hooks/usePlatforms';
import {
  usePlannerPosts,
  useAddPlannerPost,
  useDeletePlannerPost,
} from '@/features/data/hooks/usePlannerPosts';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import { useFilterStore } from '@/stores/filterStore';
import { MONTHS, YEARS } from '@/lib/constants';
import { PlannerRow } from './PlannerRow';
import { downloadTemplate } from './excel/template';
import { parsePlannerWorkbook } from './excel/importPlanner';
import { exportToXlsx } from './excel/exportPlanner';

/** Months up to and including the current month — the "Year-To-Date" window. */
const CURRENT_MONTH_INDEX = new Date().getMonth();
const YTD_MONTHS: readonly string[] = MONTHS.slice(0, CURRENT_MONTH_INDEX + 1);

const SELECT_CLASS =
  'bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[14px] font-medium outline-none cursor-pointer text-[#0B4A7B]';

/** Toolbar buttons (Template / Import / Export) — white, bordered, brand text. */
const TOOLBAR_BTN_CLASS =
  'bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[14px] font-medium outline-none cursor-pointer text-[#0B4A7B] flex items-center gap-2 hover:opacity-80 transition-opacity';

/**
 * Filter posts to the selected year/month and sort by date ascending.
 * Exported for unit tests (pure given posts + year + month).
 */
export function filterPlannerPosts(
  posts: PlannerPost[],
  year: string,
  month: string
): PlannerPost[] {
  return posts
    .filter((p) => {
      const postYear = String(p.post_date ?? '').split('-')[0];
      if (postYear !== String(year)) return false;
      if (month === 'Full Year') return true;
      if (month === 'Year-To-Date (YTD)') return YTD_MONTHS.includes(p.post_month);
      return p.post_month === month;
    })
    .sort((a, b) => a.post_date.localeCompare(b.post_date));
}

export function PlannerPage() {
  const { year, month, setYear, setMonth } = useFilterStore();
  const { showToast } = useToast();

  const postsQuery = usePlannerPosts();
  const platformsQuery = usePlatforms();
  const addPost = useAddPlannerPost();
  const deletePost = useDeletePlannerPost();

  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const posts = postsQuery.data ?? [];
  const platforms = platformsQuery.data ?? [];
  const rows = React.useMemo(
    () => filterPlannerPosts(posts, year, month),
    [posts, year, month]
  );

  /** platform_id → name, for export rows. */
  const platformNameById = React.useMemo(
    () => Object.fromEntries(platforms.map((p) => [p.id, p.name])),
    [platforms]
  );

  /** Read the chosen file, parse it, persist each row, then toast a summary. */
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const { rows: parsed, skipped } = parsePlannerWorkbook(buffer, platforms);
      for (const row of parsed) {
        await addPost.mutateAsync(row);
      }
      showToast(`Imported ${parsed.length} (skipped ${skipped})`);
    } catch {
      showToast('Import failed: invalid file');
    }
  };

  const handleExport = () => {
    exportToXlsx(rows, platformNameById);
    showToast('Exported planner data');
  };

  const handleAddRow = () => {
    const monthToUse =
      month === 'Full Year' || month === 'Year-To-Date (YTD)'
        ? MONTHS[CURRENT_MONTH_INDEX]
        : (month as (typeof MONTHS)[number]);
    const monthNum = String(MONTHS.indexOf(monthToUse) + 1).padStart(2, '0');
    const firstPlatform = platforms[0];
    if (!firstPlatform) {
      showToast('Add a platform in Settings first');
      return;
    }
    addPost.mutate({
      platform_id: firstPlatform.id,
      post_date: `${year}-${monthNum}-01`,
      theme: '',
      reference_url: '',
      notes: '',
      goal: 'Awareness',
      status: 'Planned',
      metric_views: 0,
      metric_likes: 0,
      metric_comments: 0,
      metric_reposts: 0,
      metric_saved: 0,
    });
  };

  const confirmDelete = () => {
    if (deleteId === null) return;
    deletePost.mutate(deleteId);
    setDeleteId(null);
    showToast('Row deleted');
  };

  return (
    <div className="space-y-6 h-full flex flex-col pb-10 relative">
      <ConfirmDialog
        isOpen={deleteId !== null}
        title="Delete Row"
        message="Permanently delete this content row?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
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

        {/*
          U9 TOOLBAR SLOT — Excel Template / Import / Export buttons inject here.
          Unit U8 renders nothing Excel-related; U9 wires this slot.
        */}
        <div data-toolbar className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={downloadTemplate}
            className={TOOLBAR_BTN_CLASS}
          >
            <FileSpreadsheet size={16} /> Template
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={TOOLBAR_BTN_CLASS}
          >
            <Upload size={16} /> Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImport}
            className="hidden"
            aria-label="Import planner file"
          />
          <button
            type="button"
            onClick={handleExport}
            className={TOOLBAR_BTN_CLASS}
          >
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[24px] shadow-sm border border-[#E5E5EA] flex-1 overflow-hidden flex flex-col relative">
        <div className="overflow-x-auto flex-1 custom-scrollbar">
          <table className="w-full text-left whitespace-nowrap min-w-[1400px]">
            <thead className="bg-[#F4F7F9] text-[#8E8E93] text-[11px] uppercase tracking-widest font-medium sticky top-0 z-10 border-b border-[#E5E5EA]">
              <tr>
                <th className="p-4 w-12 text-center font-medium">Day</th>
                <th className="p-4 w-32 font-medium">Date</th>
                <th className="p-4 w-28 font-medium">Platform</th>
                <th className="p-4 w-40 font-medium">Content Theme</th>
                <th className="p-4 w-28 font-medium">References</th>
                <th className="p-4 w-40 font-medium">Caption</th>
                <th className="p-4 w-28 font-medium">Goal</th>
                <th className="p-4 w-28 font-medium">Status</th>
                <th className="p-4 w-16 text-center font-medium">Impr</th>
                <th className="p-4 w-14 text-center font-medium">Likes</th>
                <th className="p-4 w-14 text-center font-medium">Comm</th>
                <th className="p-4 w-14 text-center font-medium">Repost</th>
                <th className="p-4 w-14 text-center font-medium text-[#FFCC00]">
                  Saved
                </th>
                <th className="p-4 w-16 text-center font-medium text-[#0B4A7B]">
                  Total Eng
                </th>
                <th className="p-4 w-16 text-center font-medium text-[#0B4A7B]">
                  Rate
                </th>
                <th className="p-4 w-10 text-center" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EA]">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={16}
                    className="p-10 text-center text-[#8E8E93] font-medium text-[14px]"
                  >
                    No content found.
                  </td>
                </tr>
              ) : (
                rows.map((post) => (
                  <PlannerRow
                    key={post.id}
                    post={post}
                    platforms={platforms}
                    onDelete={setDeleteId}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-[#E5E5EA] bg-white flex justify-between items-center">
          <span className="text-[12px] font-medium text-[#8E8E93] uppercase tracking-wider">
            {rows.length} entries
          </span>
          <button
            type="button"
            onClick={handleAddRow}
            className="hidden sm:flex items-center gap-1.5 font-medium text-[14px] text-[#0B4A7B] hover:opacity-80 transition-opacity"
          >
            <Plus size={16} /> Add Row
          </button>
        </div>
      </div>

      {/* Mobile FAB — same add-row action. */}
      <button
        type="button"
        aria-label="Add row"
        onClick={handleAddRow}
        className="md:hidden fixed bottom-[76px] right-4 w-14 h-14 rounded-full shadow-[0_4px_12px_rgba(11,74,123,0.3)] flex items-center justify-center text-white z-40 transition-transform active:scale-95 bg-[#0B4A7B]"
      >
        <Plus size={26} strokeWidth={2.5} />
      </button>
    </div>
  );
}

export default PlannerPage;
