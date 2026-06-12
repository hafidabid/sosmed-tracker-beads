/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import path from 'node:path'

/**
 * Integration test config — runs ONLY *.integration.test.ts and supabase/tests
 * against a real Supabase instance. These are skipped automatically when
 * SUPABASE_TEST_URL is unset (see each integration test's skipIf guard), so this
 * suite is invoked manually via `npm run test:integration`. No coverage gate.
 */
export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['**/*.integration.test.{ts,tsx}', 'supabase/tests/**/*.test.ts'],
    testTimeout: 30_000,
  },
})
