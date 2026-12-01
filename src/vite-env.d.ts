/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_TARGET?: 'local' | 'cloud'
  readonly VITE_SUPABASE_LOCAL_URL?: string
  readonly VITE_SUPABASE_LOCAL_PUBLISHABLE_KEY?: string
  readonly VITE_SUPABASE_CLOUD_URL?: string
  readonly VITE_SUPABASE_CLOUD_PUBLISHABLE_KEY?: string
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

