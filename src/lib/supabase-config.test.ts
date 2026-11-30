import { describe, expect, it } from 'vitest'
import { resolveSupabaseConfig } from './supabase-config'

describe('resolveSupabaseConfig', () => {
  const bothEnv = {
    VITE_SUPABASE_LOCAL_URL: 'http://127.0.0.1:54321',
    VITE_SUPABASE_LOCAL_ANON_KEY: 'local-key',
    VITE_SUPABASE_CLOUD_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_CLOUD_ANON_KEY: 'cloud-key',
  }

  it('defaults to local target when VITE_SUPABASE_TARGET is unset', () => {
    expect(resolveSupabaseConfig(bothEnv)).toEqual({
      target: 'local',
      url: 'http://127.0.0.1:54321',
      anonKey: 'local-key',
    })
  })

  it('selects local credentials when VITE_SUPABASE_TARGET=local', () => {
    expect(resolveSupabaseConfig({ ...bothEnv, VITE_SUPABASE_TARGET: 'local' })).toEqual({
      target: 'local',
      url: 'http://127.0.0.1:54321',
      anonKey: 'local-key',
    })
  })

  it('selects cloud credentials when VITE_SUPABASE_TARGET=cloud', () => {
    expect(resolveSupabaseConfig({ ...bothEnv, VITE_SUPABASE_TARGET: ' Cloud ' })).toEqual({
      target: 'cloud',
      url: 'https://demo.supabase.co',
      anonKey: 'cloud-key',
    })
  })

  it('falls back to VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY', () => {
    expect(
      resolveSupabaseConfig({
        VITE_SUPABASE_URL: 'https://fallback.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'fallback-key',
      }),
    ).toEqual({
      target: 'local',
      url: 'https://fallback.supabase.co',
      anonKey: 'fallback-key',
    })
  })

  it('throws when cloud is selected without cloud credentials', () => {
    expect(() =>
      resolveSupabaseConfig({
        VITE_SUPABASE_TARGET: 'cloud',
        VITE_SUPABASE_LOCAL_URL: 'http://127.0.0.1:54321',
        VITE_SUPABASE_LOCAL_ANON_KEY: 'local-key',
      }),
    ).toThrow(/VITE_SUPABASE_CLOUD_URL/)
  })

  it('throws on invalid VITE_SUPABASE_TARGET', () => {
    expect(() =>
      resolveSupabaseConfig({
        ...bothEnv,
        VITE_SUPABASE_TARGET: 'staging',
      }),
    ).toThrow(/tidak valid/)
  })
})
