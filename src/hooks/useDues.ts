import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { unwrap } from '@/lib/unwrap'
import type {
  DuesBill,
  DuesCategory,
  DuesParticipant,
  DuesPayment,
  PeriodType,
} from '@/types/models'

export const duesKeys = {
  categories: ['dues_categories'] as const,
  participants: (categoryId?: string) => ['dues_participants', categoryId ?? 'all'] as const,
  bills: (categoryId?: string) => ['v_dues_bills', categoryId ?? 'all'] as const,
  payments: ['dues_payments'] as const,
}

export function useDuesCategories() {
  return useQuery({
    queryKey: duesKeys.categories,
    queryFn: async () => {
      const data = unwrap(
        await supabase
          .from('dues_categories')
          .select('*')
          .order('is_active', { ascending: false })
          .order('name', { ascending: true }),
      )
      return (data ?? []) as DuesCategory[]
    },
  })
}

export interface CategoryInput {
  name: string
  period_type: PeriodType
  amount: number | null
  start_date: string
  is_active: boolean
}

export function useCreateDuesCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CategoryInput) => {
      return unwrap(
        await supabase
          .from('dues_categories')
          .insert({
            name: input.name.trim(),
            period_type: input.period_type,
            amount: input.period_type === 'sukarela' ? null : input.amount,
            start_date: input.start_date,
            is_active: input.is_active,
          })
          .select()
          .single(),
      ) as DuesCategory
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: duesKeys.categories }),
  })
}

export function useUpdateDuesCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: CategoryInput & { id: string }) => {
      return unwrap(
        await supabase
          .from('dues_categories')
          .update({
            name: input.name.trim(),
            period_type: input.period_type,
            amount: input.period_type === 'sukarela' ? null : input.amount,
            start_date: input.start_date,
            is_active: input.is_active,
          })
          .eq('id', id)
          .select()
          .single(),
      ) as DuesCategory
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: duesKeys.categories })
      void qc.invalidateQueries({ queryKey: ['v_dues_bills'] })
    },
  })
}

export function useDeleteDuesCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('dues_categories').delete().eq('id', id))
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: duesKeys.categories })
      void qc.invalidateQueries({ queryKey: ['v_dues_bills'] })
    },
  })
}

export function useDuesParticipants(categoryId?: string) {
  return useQuery({
    queryKey: duesKeys.participants(categoryId),
    queryFn: async () => {
      let q = supabase.from('dues_participants').select('*')
      if (categoryId) q = q.eq('category_id', categoryId)
      const data = unwrap(await q)
      return (data ?? []) as DuesParticipant[]
    },
  })
}

export function useAddDuesParticipants() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (rows: Array<{ category_id: string; member_id: string; start_date: string }>) => {
      unwrap(
        await supabase
          .from('dues_participants')
          .upsert(rows, { onConflict: 'category_id,member_id' }),
      )
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['dues_participants'] })
      void qc.invalidateQueries({ queryKey: ['v_dues_bills'] })
    },
  })
}

export function useUpdateParticipantStartDate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      category_id,
      member_id,
      start_date,
    }: {
      category_id: string
      member_id: string
      start_date: string
    }) => {
      unwrap(
        await supabase
          .from('dues_participants')
          .update({ start_date })
          .eq('category_id', category_id)
          .eq('member_id', member_id),
      )
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['dues_participants'] })
      void qc.invalidateQueries({ queryKey: ['v_dues_bills'] })
    },
  })
}

export function useRemoveDuesParticipant() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ category_id, member_id }: { category_id: string; member_id: string }) => {
      unwrap(
        await supabase
          .from('dues_participants')
          .delete()
          .eq('category_id', category_id)
          .eq('member_id', member_id),
      )
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['dues_participants'] })
      void qc.invalidateQueries({ queryKey: ['v_dues_bills'] })
    },
  })
}

export function useDuesBills(categoryId?: string) {
  return useQuery({
    queryKey: duesKeys.bills(categoryId),
    queryFn: async () => {
      let q = supabase.from('v_dues_bills').select('*').order('period_start', { ascending: false })
      if (categoryId) q = q.eq('category_id', categoryId)
      const data = unwrap(await q)
      return (data ?? []) as DuesBill[]
    },
  })
}

export function useDuesPayments() {
  return useQuery({
    queryKey: duesKeys.payments,
    queryFn: async () => {
      const data = unwrap(
        await supabase
          .from('dues_payments')
          .select('*')
          .order('paid_at', { ascending: false })
          .order('created_at', { ascending: false }),
      )
      return (data ?? []) as DuesPayment[]
    },
  })
}

export function useRecordDuesPayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      member_id: string
      category_id: string
      period_keys: string[]
      paid_at: string
      amount_per_period: number
      note?: string | null
    }) => {
      return unwrap(
        await supabase.rpc('record_dues_payment', {
          p_member_id: input.member_id,
          p_category_id: input.category_id,
          p_period_keys: input.period_keys,
          p_paid_at: input.paid_at,
          p_amount_per_period: input.amount_per_period,
          p_note: input.note?.trim() || undefined,
        }),
      ) as DuesPayment[]
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: duesKeys.payments })
      void qc.invalidateQueries({ queryKey: ['v_dues_bills'] })
    },
  })
}

export function useDeleteDuesPayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('dues_payments').delete().eq('id', id))
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: duesKeys.payments })
      void qc.invalidateQueries({ queryKey: ['v_dues_bills'] })
    },
  })
}
