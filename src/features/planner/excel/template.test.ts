/**
 * Offline unit tests for the Excel template builder + download.
 * Mocks the `xlsx` package so downloadTemplate does no real file IO.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { json_to_sheet, book_new, book_append_sheet, writeFile } = vi.hoisted(() => ({
  json_to_sheet: vi.fn(() => ({ sheet: true })),
  book_new: vi.fn(() => ({ wb: true })),
  book_append_sheet: vi.fn(),
  writeFile: vi.fn(),
}));

vi.mock('xlsx', () => ({
  utils: { json_to_sheet, book_new, book_append_sheet },
  writeFile,
}));

import { buildTemplateRows, downloadTemplate } from './template';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('buildTemplateRows', () => {
  it('returns one example row with the exact import column headers', () => {
    const rows = buildTemplateRows();
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0])).toEqual([
      'Date',
      'Platform',
      'Content Theme',
      'References',
      'Caption',
      'Goal',
      'Status',
      'Impression',
      'Likes',
      'Comment',
      'Repost',
      'Saved',
    ]);
    expect(rows[0].Date).toBe('2026-01-01');
    expect(rows[0].Platform).toBe('Instagram');
  });
});

describe('downloadTemplate', () => {
  it('builds the sheet/workbook and writes the file', () => {
    expect(() => downloadTemplate()).not.toThrow();
    expect(json_to_sheet).toHaveBeenCalledWith(buildTemplateRows());
    expect(book_new).toHaveBeenCalled();
    expect(book_append_sheet).toHaveBeenCalledWith(
      { wb: true },
      { sheet: true },
      'Template_Import'
    );
    expect(writeFile).toHaveBeenCalledWith(
      { wb: true },
      'Template_Import_Nicslab.xlsx'
    );
  });
});
