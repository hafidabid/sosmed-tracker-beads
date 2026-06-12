/**
 * Excel template download (Unit U9).
 *
 * Builds a one-row example workbook the user fills in, then re-imports via
 * `parsePlannerWorkbook`. Column order/headers MUST match what the importer
 * reads (Date, Platform, Content Theme, References, Caption, Goal, Status,
 * Impression, Likes, Comment, Repost, Saved).
 *
 * Ported from docs/prototype.html `downloadTemplate` (~1163-1175), using the
 * `xlsx` npm package instead of the global `window.XLSX`.
 */
import * as XLSX from 'xlsx';

/** One template/import row, keyed by the exact column headers. */
export interface TemplateRow {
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
}

/**
 * PURE: the example rows written into the template. Exported for unit tests so
 * the column set/order can be asserted without triggering a file download.
 */
export function buildTemplateRows(): TemplateRow[] {
  return [
    {
      Date: '2026-01-01',
      Platform: 'Instagram',
      'Content Theme': 'Example Content Title',
      References: 'https://link.com',
      Caption: 'Draft caption...',
      Goal: 'Awareness',
      Status: 'Planned',
      Impression: 0,
      Likes: 0,
      Comment: 0,
      Repost: 0,
      Saved: 0,
    },
  ];
}

/** Build (and download) the template workbook in the browser. */
export function downloadTemplate(): void {
  const ws = XLSX.utils.json_to_sheet(buildTemplateRows());
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template_Import');
  XLSX.writeFile(wb, 'Template_Import_Nicslab.xlsx');
}
