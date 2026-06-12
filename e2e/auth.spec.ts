import { test, expect } from '@playwright/test'
import { hasCreds, login } from './helpers'

// Covers F1 / AE1: a user can authenticate and land in the workspace-scoped app.
test.describe('auth', () => {
  test.skip(!hasCreds, 'Set E2E_EMAIL / E2E_PASSWORD to run e2e against a Supabase instance')

  test('shows the login form when signed out', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  })

  test('logs in and lands on the authenticated shell', async ({ page }) => {
    await login(page)
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
  })
})
