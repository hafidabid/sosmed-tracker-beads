/**
 * Round-trip tests for `parsePlannerWorkbook`: build a real workbook in-memory
 * with the `xlsx` utils, write it to bytes, then parse it back. This exercises
 * the actual XLSX read path (serial-date conversion, column-shift auto-fix,
 * platform-name resolution, skip counting).
 */
import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import { parsePlannerWorkbook } from './importPlanner';

const PLATFORMS = [
  { id: 'p-ig', name: 'Instagram' },
  { id: 'p-x', name: 'X' },
];

/** Build an XLSX byte buffer from an array of plain row objects. */
function buildWorkbookBytes(rows: Record<string, unknown>[]): Uint8Array {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new Uint8Array(out as ArrayBuffer);
}

describe('parsePlannerWorkbook', () => {
  it('maps a normal row platform name -> id and derives post_month', () => {
    const bytes = buildWorkbookBytes([
      {
        Date: '2026-03-14',
        Platform: 'Instagram',
        'Content Theme': 'Spring launch',
        References: 'https://ex.com',
        Caption: 'Hello',
        Goal: 'Conversion',
        Status: 'Planned',
        Impression: 100,
        Likes: 10,
        Comment: 2,
        Repost: 3,
        Saved: 4,
      },
    ]);

    const { rows, skipped } = parsePlannerWorkbook(bytes, PLATFORMS);

    expect(skipped).toBe(0);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      platform_id: 'p-ig',
      post_date: '2026-03-14',
      post_month: 'March',
      theme: 'Spring launch',
      reference_url: 'https://ex.com',
      notes: 'Hello',
      goal: 'Conversion',
      status: 'Planned',
      metric_views: 100,
      metric_likes: 10,
      metric_comments: 2,
      metric_reposts: 3,
      metric_saved: 4,
    });
  });

  it('converts an Excel serial-date cell to YYYY-MM-DD', () => {
    // 45658 = 2025-01-01 (days since 1899-12-30).
    const bytes = buildWorkbookBytes([
      {
        Date: 45658,
        Platform: 'X',
        'Content Theme': 'Serial date row',
        References: '',
        Caption: '',
        Goal: 'Awareness',
        Status: 'Planned',
        Impression: 0,
        Likes: 0,
        Comment: 0,
        Repost: 0,
        Saved: 0,
      },
    ]);

    const { rows } = parsePlannerWorkbook(bytes, PLATFORMS);

    expect(rows).toHaveLength(1);
    expect(rows[0].post_date).toBe('2025-01-01');
    expect(rows[0].post_month).toBe('January');
    expect(rows[0].platform_id).toBe('p-x');
  });

  it('auto-fixes a column-shifted row (platform name in Content Theme)', () => {
    // Shifted: Platform empty, the platform name landed in Content Theme,
    // and Theme/References/Caption are each one column to the right.
    const bytes = buildWorkbookBytes([
      {
        Date: '2026-05-02',
        Platform: '',
        'Content Theme': 'Instagram',
        References: 'Real theme here',
        Caption: 'https://real-ref.com',
        Goal: 'Awareness',
        Status: 'Planned',
        Impression: 5,
        Likes: 1,
        Comment: 0,
        Repost: 0,
        Saved: 0,
      },
    ]);

    const { rows, skipped } = parsePlannerWorkbook(bytes, PLATFORMS);

    expect(skipped).toBe(0);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      platform_id: 'p-ig',
      theme: 'Real theme here',
      reference_url: 'https://real-ref.com',
      notes: '',
    });
  });

  it('skips and counts a row whose platform matches no platform', () => {
    const bytes = buildWorkbookBytes([
      {
        Date: '2026-02-01',
        Platform: 'Instagram',
        'Content Theme': 'Kept',
        References: '',
        Caption: '',
        Goal: 'Awareness',
        Status: 'Planned',
        Impression: 0,
        Likes: 0,
        Comment: 0,
        Repost: 0,
        Saved: 0,
      },
      {
        Date: '2026-02-02',
        Platform: 'TikTok',
        'Content Theme': 'Dropped',
        References: '',
        Caption: '',
        Goal: 'Awareness',
        Status: 'Planned',
        Impression: 0,
        Likes: 0,
        Comment: 0,
        Repost: 0,
        Saved: 0,
      },
    ]);

    const { rows, skipped } = parsePlannerWorkbook(bytes, PLATFORMS);

    expect(skipped).toBe(1);
    expect(rows).toHaveLength(1);
    expect(rows[0].theme).toBe('Kept');
  });

  it('matches platform names case-insensitively', () => {
    const bytes = buildWorkbookBytes([
      {
        Date: '2026-01-01',
        Platform: 'instagram',
        'Content Theme': 'lower',
        References: '',
        Caption: '',
        Goal: 'Awareness',
        Status: 'Planned',
        Impression: 0,
        Likes: 0,
        Comment: 0,
        Repost: 0,
        Saved: 0,
      },
    ]);

    const { rows, skipped } = parsePlannerWorkbook(bytes, PLATFORMS);
    expect(skipped).toBe(0);
    expect(rows[0].platform_id).toBe('p-ig');
  });
});
