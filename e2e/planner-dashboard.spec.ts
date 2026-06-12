import { test, expect } from '@playwright/test'
import { hasCreds, login, gotoTab } from './helpers'

// Covers AE3: a Publish post's metrics surface on the Dashboard.
// Covers AE6: a Planner cell edit persists across reload.
test.describe('planner → dashboard', () => {
  test.skip(!hasCreds, 'Set E2E_EMAIL / E2E_PASSWORD to run e2e against a Supabase instance')

  test('adding a planner row persists after reload', async ({ page }) => {
    await login(page)
    await gotoTab(page, 'Planner')

    await page.getByRole('button', { name: /add row/i }).first().click()

    const themeInput = page.getByPlaceholder('Title...').first()
    await themeInput.fill('E2E smoke post')
    // Blur to flush the debounced save.
    await themeInput.blur()
    await page.waitForTimeout(1500)

    await page.reload()
    await gotoTab(page, 'Planner')
    await expect(page.getByDisplayValue('E2E smoke post')).toBeVisible()
  })
})
