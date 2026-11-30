/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_TARGET?: 'local' | 'cloud'
  readonly VITE_SUPABASE_LOCAL_URL?: string
  readonly VITE_SUPABASE_LOCAL_ANON_KEY?: string
  readonly VITE_SUPABASE_CLOUD_URL?: string
  readonly VITE_SUPABASE_CLOUD_ANON_KEY?: string
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

