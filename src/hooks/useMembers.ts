import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { unwrap } from '@/lib/unwrap'
import type { Gender, Member, Position, Role } from '@/types/models'

export const memberKeys = {
  all: ['members'] as const,
}

async function callAdminUsers<T = unknown>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('admin-users', { body })
  if (error) {
    // Try to read JSON error from Response context if present.
    const ctx = (error as { context?: Response }).context
    if (ctx) {
      const payload = await ctx.json().catch(() => null)
      if (payload?.error) throw new Error(payload.error)
    }
    throw new Error(error.message || 'Gagal menghubungi fungsi admin-users')
  }
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error))
  }
  return data as T
}

export function useMembers(enabled = true) {
  return useQuery({
    queryKey: memberKeys.all,
    enabled,
    queryFn: async () => {
      const data = unwrap(
        await supabase
          .from('members')
          .select('*')
          .order('is_active', { ascending: false })
          .order('full_name', { ascending: true }),
      )
      return (data ?? []) as Member[]
    },
  })
}

export interface CreateMemberInput {
  username: string
  password: string
  full_name: string
  phone?: string | null
  gender?: Gender | null
  position: Position
  role: Exclude<Role, 'super_admin'>
}

export function useCreateMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateMemberInput) => {
      const res = await callAdminUsers<{ member: Member }>({ action: 'create', ...input })
      return res.member
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: memberKeys.all })
    },
  })
}

export interface UpdateMemberInput {
  id: string
  username: string
  prevUsername: string
  full_name: string
  phone?: string | null
  gender?: Gender | null
  position: Position
  role: Role
  prevRole: Role
}

export function useUpdateMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: UpdateMemberInput) => {
      const nextUsername = input.username.trim().toLowerCase()
      if (nextUsername !== input.prevUsername) {
        await callAdminUsers({
          action: 'update_username',
          member_id: input.id,
          username: nextUsername,
        })
      }

      const isTransferringSuperAdmin =
        input.role === 'super_admin' && input.prevRole !== 'super_admin'

      const updatePayload: {
        full_name: string
        phone: string | null
        gender: Gender | null
        position: Position
        role?: Role
      } = {
        full_name: input.full_name.trim(),
        phone: input.phone?.trim() || null,
        gender: input.gender ?? null,
        position: input.position,
      }

      if (!isTransferringSuperAdmin && input.prevRole !== 'super_admin') {
        updatePayload.role = input.role
      }

      let data = unwrap(
        await supabase
          .from('members')
          .update(updatePayload)
          .eq('id', input.id)
          .select()
          .single(),
      )

      if (isTransferringSuperAdmin) {
        data = unwrap(
          await supabase.rpc('transfer_super_admin', { p_target_member_id: input.id }),
        )
      }

      return data as Member
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: memberKeys.all })
    },
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ member_id, password }: { member_id: string; password: string }) => {
      await callAdminUsers({ action: 'reset_password', member_id, password })
    },
  })
}

export function useDeactivateMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ member_id, inactive_at }: { member_id: string; inactive_at: string }) => {
      await callAdminUsers({ action: 'deactivate', member_id, inactive_at })
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: memberKeys.all })
    },
  })
}

export function useReactivateMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (member_id: string) => {
      await callAdminUsers({ action: 'reactivate', member_id })
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: memberKeys.all })
    },
  })
}

