import { type Page, expect } from '@playwright/test'

/**
 * E2E tests need a running app (Vite dev server via playwright webServer) AND a
 * configured Supabase instance with a pre-created test user. They auto-skip when
 * E2E_EMAIL / E2E_PASSWORD are unset, so the suite is opt-in:
 *
 *   E2E_EMAIL=test@example.com E2E_PASSWORD=secret123 npm run e2e
 *
 * The test user must already exist (signup also works, but a stable user avoids
 * email-uniqueness churn). Email confirmation should be OFF (see docs/supabase.md §6).
 */
export const E2E_EMAIL = process.env.E2E_EMAIL ?? ''
export const E2E_PASSWORD = process.env.E2E_PASSWORD ?? ''
export const hasCreds = Boolean(E2E_EMAIL && E2E_PASSWORD)

/** Log in via the email/password form and wait for the authenticated shell. */
export async function login(page: Page): Promise<void> {
  await page.goto('/')
  await page.getByLabel('Email').fill(E2E_EMAIL)
  await page.getByLabel('Password').fill(E2E_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  // The authenticated shell shows the Dashboard heading.
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible({
    timeout: 15_000,
  })
}

/** Switch to a tab via the desktop sidebar nav. */
export async function gotoTab(page: Page, label: string): Promise<void> {
  await page.getByRole('button', { name: label }).first().click()
}
