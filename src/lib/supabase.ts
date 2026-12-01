import { createClient } from '@supabase/supabase-js'
import { resolveSupabaseConfig } from '@/lib/supabase-config'
import type { Database } from '@/types/database'

const { target, url, publishableKey } = resolveSupabaseConfig(import.meta.env)

export const supabaseTarget = target

export const supabase = createClient<Database>(url, publishableKey, {
  auth: { persistSession: true, autoRefreshToken: true },
})

/** Usernames map to a synthetic email used by Supabase Auth. */
export const EMAIL_DOMAIN = 'kartar.local'
export const usernameToEmail = (username: string) =>
  `${username.trim().toLowerCase()}@${EMAIL_DOMAIN}`

