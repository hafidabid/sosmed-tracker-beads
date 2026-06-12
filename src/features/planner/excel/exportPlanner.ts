/**
 * Excel export (Unit U9) — PURE row building + file write.
 *
 * Ported from docs/prototype.html `exportToExcel` (~1249-1267). Each planner post
 * becomes a flat export object with the platform NAME (resolved from id), a
 * derived weekday, and the computed Engagement + Engagement Rate:
 *   engagement = likes + reposts + comments + saved
 *   rate       = views > 0 ? (engagement / views * 100).toFixed(1) + '%' : '0%'
 */
import * as XLSX from 'xlsx';
import type { Tables } from '@/lib/database.types';

type PlannerPost = Tables<'planner_posts'>;

/** One flat export row, keyed by the spreadsheet column headers. */
export interface ExportRow {
  Day: string;
  Date: string;
  Platform: string;
  'Content Theme': string;
  References: string;
  Caption: string;
  Goal: string;
  Status: string;
  Impression: number;
  Likes: number;
  Comment: number;
  Repost: number;
  Saved: number;
  Engagement: number;
  'Engagement Rate': string;
}

/** Weekday name for an ISO date, or '' when unparseable. */
function deriveDayName(date: string): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { weekday: 'long' });
}

/**
 * PURE: map planner posts → export rows. `platformNameById` resolves each post's
 * `platform_id` to a display name (falls back to the raw id when unknown).
 */
export function buildExportRows(
  posts: PlannerPost[],
  platformNameById: Record<string, string>
): ExportRow[] {
  return posts.map((post) => {
    const likes = Number(post.metric_likes) || 0;
    const reposts = Number(post.metric_reposts) || 0;
    const comments = Number(post.metric_comments) || 0;
    const saved = Number(post.metric_saved) || 0;
    const views = Number(post.metric_views) || 0;
    const engagement = likes + reposts + comments + saved;
    const engRate =
      views > 0 ? `${((engagement / views) * 100).toFixed(1)}%` : '0%';

    return {
      Day: deriveDayName(post.post_date),
      Date: post.post_date,
      Platform: platformNameById[post.platform_id] ?? post.platform_id,
      'Content Theme': post.theme,
      References: post.reference_url ?? '',
      Caption: post.notes ?? '',
      Goal: post.goal,
      Status: post.status,
      Impression: views,
      Likes: likes,
      Comment: comments,
      Repost: reposts,
      Saved: saved,
      Engagement: engagement,
      'Engagement Rate': engRate,
    };
  });
}

/** Build (and download) the export workbook in the browser. */
export function exportToXlsx(
  posts: PlannerPost[],
  platformNameById: Record<string, string>
): void {
  const ws = XLSX.utils.json_to_sheet(buildExportRows(posts, platformNameById));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Planner_Data');
  XLSX.writeFile(wb, 'Nicslab_Content_Planner.xlsx');
}
