import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { unwrap } from '@/lib/unwrap'
import type {
  SavingsBalance,
  SavingsDeposit,
  SavingsWithdrawal,
  SavingsWithdrawalItem,
} from '@/types/models'

export const savingsKeys = {
  balances: ['v_savings_balance'] as const,
  deposits: ['savings_deposits'] as const,
  withdrawals: ['savings_withdrawals'] as const,
}

export interface WithdrawalWithItems extends SavingsWithdrawal {
  savings_withdrawal_items: SavingsWithdrawalItem[]
}

export function useSavingsBalances() {
  return useQuery({
    queryKey: savingsKeys.balances,
    queryFn: async () => {
      const data = unwrap(await supabase.from('v_savings_balance').select('*'))
      return ((data ?? []) as SavingsBalance[]).map((r) => ({
        ...r,
        balance: Number(r.balance),
        deposit_count: Number(r.deposit_count),
      }))
    },
  })
}

export function useSavingsDeposits() {
  return useQuery({
    queryKey: savingsKeys.deposits,
    queryFn: async () => {
      const data = unwrap(
        await supabase
          .from('savings_deposits')
          .select('*')
          .order('date', { ascending: false })
          .order('created_at', { ascending: false }),
      )
      return ((data ?? []) as SavingsDeposit[]).map((d) => ({
        ...d,
        amount: Number(d.amount),
      }))
    },
  })
}

export function useCreateSavingsDeposit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      member_id: string
      amount: number
      date: string
      note?: string | null
    }) => {
      return unwrap(
        await supabase
          .from('savings_deposits')
          .insert({
            member_id: input.member_id,
            amount: input.amount,
            date: input.date,
            note: input.note?.trim() || null,
          })
          .select()
          .single(),
      ) as SavingsDeposit
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: savingsKeys.balances })
      void qc.invalidateQueries({ queryKey: savingsKeys.deposits })
    },
  })
}

export function useDeleteSavingsDeposit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('savings_deposits').delete().eq('id', id))
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: savingsKeys.balances })
      void qc.invalidateQueries({ queryKey: savingsKeys.deposits })
    },
  })
}

export function useSavingsWithdrawals() {
  return useQuery({
    queryKey: savingsKeys.withdrawals,
    queryFn: async () => {
      const data = unwrap(
        await supabase
          .from('savings_withdrawals')
          .select('*, savings_withdrawal_items(*)')
          .order('date', { ascending: false })
          .order('created_at', { ascending: false }),
      )
      return ((data ?? []) as WithdrawalWithItems[]).map((w) => ({
        ...w,
        savings_withdrawal_items: (w.savings_withdrawal_items ?? []).map((i) => ({
          ...i,
          amount: Number(i.amount),
        })),
      }))
    },
  })
}

export function useWithdrawAllSavings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ date, note }: { date: string; note?: string | null }) => {
      return unwrap(
        await supabase.rpc('withdraw_all_savings', {
          p_date: date,
          p_note: note?.trim() || undefined,
        }),
      ) as SavingsWithdrawal
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: savingsKeys.balances })
      void qc.invalidateQueries({ queryKey: savingsKeys.deposits })
      void qc.invalidateQueries({ queryKey: savingsKeys.withdrawals })
    },
  })
}
