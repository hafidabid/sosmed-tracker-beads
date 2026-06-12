import { test, expect } from '@playwright/test'
import * as XLSX from 'xlsx'
import { hasCreds, login, gotoTab } from './helpers'

// Covers AE/R6 (smoke): importing an XLSX adds rows to the Planner.
// The import maps platform names to the workspace's platforms, so the test row
// uses a platform that must exist in the test workspace (seed it first — see
// docs/supabase.md §7). Adjust PLATFORM to one of your seeded platforms.
const PLATFORM = process.env.E2E_PLATFORM ?? 'Instagram'

test.describe('excel import', () => {
  test.skip(!hasCreds, 'Set E2E_EMAIL / E2E_PASSWORD to run e2e against a Supabase instance')

  test('imports a row from an xlsx file', async ({ page }) => {
    await login(page)
    await gotoTab(page, 'Planner')

    const rows = [
      {
        Date: '2026-04-02',
        Platform: PLATFORM,
        'Content Theme': 'Imported from xlsx',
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
    ]
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer

    await page.getByLabel(/import/i).setInputFiles({
      name: 'import.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer,
    })

    await expect(page.getByDisplayValue('Imported from xlsx')).toBeVisible({ timeout: 10_000 })
  })
})
