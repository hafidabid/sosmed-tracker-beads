/**
 * Excel import (Unit U9) — PURE workbook parsing.
 *
 * Ported from docs/prototype.html `handleFileUpload` (~1177-1247), preserving two
 * subtle behaviours:
 *   1. Excel SERIAL DATE conversion — when a cell is a number, XLSX hands us the
 *      Excel serial (days since 1899-12-30); we convert it to `YYYY-MM-DD`.
 *   2. COLUMN-SHIFT AUTO-FIX — some CSV exports shift every column right by one
 *      so the platform name lands in "Content Theme". When that's detected we
 *      remap Platform/Theme/References/Caption back into place.
 *
 * The function is pure: it takes raw workbook bytes + the workspace platform list
 * and returns insert payloads (minus workspace_id, which the caller adds) plus a
 * count of rows skipped because their Platform name didn't match any platform.
 */
import * as XLSX from 'xlsx';
import type { TablesInsert } from '@/lib/database.types';
import { derivePostMonth } from '@/features/data/queries/plannerPosts';

/** A planner insert payload WITHOUT workspace_id (the caller adds that). */
export type PlannerInsert = Omit<TablesInsert<'planner_posts'>, 'workspace_id'>;

/** Result of parsing a workbook: ready-to-insert rows + a skipped-row count. */
export interface ParseResult {
  rows: PlannerInsert[];
  skipped: number;
}

/** Platform names that, appearing in "Content Theme", signal a shifted row. */
const KNOWN_PLATFORM_NAMES = [
  'Facebook',
  'Instagram',
  'X',
  'YouTube',
  'LinkedIn',
  'Twitter',
];

/** Raw row shape after `sheet_to_json` (all columns optional/loosely typed). */
interface RawRow {
  Date?: string | number;
  Platform?: string;
  'Content Theme'?: string;
  References?: string;
  Caption?: string;
  Goal?: string;
  Status?: string;
  Impression?: string | number;
  Likes?: string | number;
  Comment?: string | number;
  Repost?: string | number;
  Saved?: string | number;
}

/**
 * Convert a raw Date cell into a `YYYY-MM-DD` string.
 *   - number → Excel serial (days since 1899-12-30) → ISO date
 *   - string → parsed when possible, else passed through
 *   - empty/missing → `'2026-01-01'` fallback (matches the prototype)
 */
function normalizeDate(rawDate: string | number | undefined | null): string {
  if (rawDate === undefined || rawDate === null || rawDate === '') {
    return '2026-01-01';
  }
  if (typeof rawDate === 'number') {
    const jsDate = new Date(Math.round((rawDate - 25569) * 86400 * 1000));
    return jsDate.toISOString().split('T')[0];
  }
  const str = String(rawDate);
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return str;
}

/** Coerce a possibly-string metric cell to a non-NaN number (0 fallback). */
function toMetric(value: string | number | undefined): number {
  return Number(value) || 0;
}

/**
 * PURE: parse workbook bytes into planner insert payloads + a skipped count.
 *
 * Platform NAME → platform_id is resolved case-insensitively against `platforms`;
 * rows whose platform doesn't match any are SKIPPED (counted), since
 * `planner_posts.platform_id` is NOT NULL.
 */
export function parsePlannerWorkbook(
  data: ArrayBuffer | Uint8Array,
  platforms: { id: string; name: string }[]
): ParseResult {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const wb = XLSX.read(bytes, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  const sheet = sheetName ? wb.Sheets[sheetName] : undefined;
  if (!sheet) return { rows: [], skipped: 0 };

  const jsonData = XLSX.utils.sheet_to_json<RawRow>(sheet);

  const idByName = new Map<string, string>();
  for (const p of platforms) {
    idByName.set(p.name.toLowerCase(), p.id);
  }

  const rows: PlannerInsert[] = [];
  let skipped = 0;

  for (const row of jsonData) {
    const dateStr = normalizeDate(row.Date);

    // --- COLUMN-SHIFT AUTO-FIX (ported from prototype) ---
    let finalPlatform = row.Platform ?? '';
    let finalTheme = row['Content Theme'] ?? '';
    let finalReferences = row.References ?? '';
    let finalCaption = row.Caption ?? '';

    const contentThemeStr = String(row['Content Theme'] ?? '').toLowerCase();
    const isShifted = KNOWN_PLATFORM_NAMES.some((p) =>
      contentThemeStr.includes(p.toLowerCase())
    );

    if (isShifted) {
      finalPlatform = row['Content Theme'] ?? '';
      finalTheme = row.References ?? '';
      finalReferences = row.Caption ?? '';
      finalCaption = '';
    }
    // -----------------------------------------------------

    const platformId = idByName.get(String(finalPlatform).toLowerCase());
    if (!platformId) {
      skipped += 1;
      continue;
    }

    rows.push({
      platform_id: platformId,
      post_date: dateStr,
      post_month: derivePostMonth(dateStr),
      theme: String(finalTheme),
      reference_url: String(finalReferences),
      notes: String(finalCaption),
      goal: row.Goal ? String(row.Goal) : 'Awareness',
      status: row.Status ? String(row.Status) : 'Planned',
      metric_views: toMetric(row.Impression),
      metric_likes: toMetric(row.Likes),
      metric_comments: toMetric(row.Comment),
      metric_reposts: toMetric(row.Repost),
      metric_saved: toMetric(row.Saved),
    });
  }

  return { rows, skipped };
}
