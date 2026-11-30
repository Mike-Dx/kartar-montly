import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, usernameToEmail } from '@/lib/supabase'
import type { Member } from '@/types/models'

interface AuthContextValue {
  session: Session | null
  member: Member | null
  isAdmin: boolean
  isSuperAdmin: boolean
  loading: boolean
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refreshMember: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function fetchCurrentMember(userId: string): Promise<Member | null> {
  const { data, error } = await supabase
    .from('members')
    .select('*')
    .eq('auth_user_id', userId)
    .maybeSingle()
  if (error) {
    console.error('Failed to load member profile:', error)
    return null
  }
  return (data as Member | null) ?? null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [member, setMember] = useState<Member | null>(null)
  const [loading, setLoading] = useState(true)

  const syncSession = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession)
    if (!nextSession?.user) {
      setMember(null)
      setLoading(false)
      return
    }
    const profile = await fetchCurrentMember(nextSession.user.id)
    if (profile && !profile.is_active) {
      await supabase.auth.signOut()
      setSession(null)
      setMember(null)
      setLoading(false)
      return
    }
    setMember(profile)
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) void syncSession(data.session)
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) void syncSession(nextSession)
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [syncSession])

  const signIn = useCallback(async (username: string, password: string) => {
    const email = usernameToEmail(username)
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      if (error.message.toLowerCase().includes('banned')) {
        throw new Error('Akun Anda sedang dinonaktifkan. Hubungi pengurus.')
      }
      if (error.message.toLowerCase().includes('invalid login credentials')) {
        throw new Error('Username atau password salah.')
      }
      throw error
    }
    if (data.user) {
      const profile = await fetchCurrentMember(data.user.id)
      if (!profile) {
        await supabase.auth.signOut()
        throw new Error('Data anggota tidak ditemukan untuk akun ini.')
      }
      if (!profile.is_active) {
        await supabase.auth.signOut()
        throw new Error('Akun Anda sedang dinonaktifkan. Hubungi pengurus.')
      }
      setMember(profile)
    }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setSession(null)
    setMember(null)
  }, [])

  const refreshMember = useCallback(async () => {
    if (!session?.user) return
    const profile = await fetchCurrentMember(session.user.id)
    setMember(profile)
  }, [session?.user])

  const isSuperAdmin = Boolean(member && member.is_active && member.role === 'super_admin')
  const isAdmin = Boolean(
    member && member.is_active && (member.role === 'super_admin' || member.role === 'admin'),
  )

  const value = useMemo<AuthContextValue>(
    () => ({ session, member, isAdmin, isSuperAdmin, loading, signIn, signOut, refreshMember }),
    [session, member, isAdmin, isSuperAdmin, loading, signIn, signOut, refreshMember],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

