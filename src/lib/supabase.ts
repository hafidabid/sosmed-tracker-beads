import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

/**
 * Validate and read the Supabase browser env. Uses the NEW publishable-key naming
 * (not the legacy anon key). Extracted as a pure function so both the present and
 * missing branches are unit-testable without real env.
 */
export function readSupabaseEnv(env: {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
}): { url: string; key: string } {
  const url = env.VITE_SUPABASE_URL
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url) throw new Error('Missing VITE_SUPABASE_URL')
  if (!key) throw new Error('Missing VITE_SUPABASE_PUBLISHABLE_KEY')
  return { url, key }
}

const { url, key } = readSupabaseEnv(import.meta.env)

export const supabase = createClient<Database>(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})
