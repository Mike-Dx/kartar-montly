export type SupabaseTarget = 'local' | 'cloud'

export interface SupabaseEnv {
  readonly VITE_SUPABASE_TARGET?: string
  readonly VITE_SUPABASE_LOCAL_URL?: string
  readonly VITE_SUPABASE_LOCAL_PUBLISHABLE_KEY?: string
  readonly VITE_SUPABASE_CLOUD_URL?: string
  readonly VITE_SUPABASE_CLOUD_PUBLISHABLE_KEY?: string
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

export interface SupabaseConfig {
  target: SupabaseTarget
  url: string
  publishableKey: string
}

export function resolveSupabaseConfig(env: SupabaseEnv): SupabaseConfig {
  const rawTarget = env.VITE_SUPABASE_TARGET?.trim().toLowerCase()

  if (rawTarget && rawTarget !== 'local' && rawTarget !== 'cloud') {
    throw new Error(
      `VITE_SUPABASE_TARGET="${env.VITE_SUPABASE_TARGET}" tidak valid. Gunakan "local" atau "cloud".`,
    )
  }

  const target: SupabaseTarget = rawTarget === 'cloud' ? 'cloud' : 'local'

  const url =
    target === 'cloud'
      ? env.VITE_SUPABASE_CLOUD_URL?.trim() || env.VITE_SUPABASE_URL?.trim()
      : env.VITE_SUPABASE_LOCAL_URL?.trim() || env.VITE_SUPABASE_URL?.trim()

  const publishableKey =
    target === 'cloud'
      ? env.VITE_SUPABASE_CLOUD_PUBLISHABLE_KEY?.trim() ||
        env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
      : env.VITE_SUPABASE_LOCAL_PUBLISHABLE_KEY?.trim() ||
        env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!url || !publishableKey) {
    const prefix = target === 'cloud' ? 'VITE_SUPABASE_CLOUD' : 'VITE_SUPABASE_LOCAL'
    throw new Error(
      `${prefix}_URL dan ${prefix}_PUBLISHABLE_KEY (atau VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY) wajib diisi di .env.local untuk target "${target}".`,
    )
  }

  return { target, url, publishableKey }
}
