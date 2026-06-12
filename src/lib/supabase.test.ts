import { describe, it, expect } from 'vitest'
import { readSupabaseEnv } from './supabase'

describe('readSupabaseEnv', () => {
  it('returns url and key when both are present', () => {
    const result = readSupabaseEnv({
      VITE_SUPABASE_URL: 'http://localhost:54321',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc',
    })
    expect(result).toEqual({
      url: 'http://localhost:54321',
      key: 'sb_publishable_abc',
    })
  })

  it('throws a clear error when the URL is missing', () => {
    expect(() =>
      readSupabaseEnv({ VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc' }),
    ).toThrow(/VITE_SUPABASE_URL/)
  })

  it('throws a clear error when the publishable key is missing', () => {
    expect(() =>
      readSupabaseEnv({ VITE_SUPABASE_URL: 'http://localhost:54321' }),
    ).toThrow(/VITE_SUPABASE_PUBLISHABLE_KEY/)
  })
})
