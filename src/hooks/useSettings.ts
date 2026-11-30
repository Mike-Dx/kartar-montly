import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { unwrap } from '@/lib/unwrap'
import type { Settings } from '@/types/models'

export const settingsKeys = {
  all: ['settings'] as const,
}

export function useSettings() {
  return useQuery({
    queryKey: settingsKeys.all,
    queryFn: async () => {
      const data = unwrap(
        await supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
      ) as Settings | null
      return data ?? { id: 1, org_name: 'Karang Taruna' }
    },
    staleTime: 5 * 60_000,
  })
}

export function useUpdateSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (org_name: string) => {
      return unwrap(
        await supabase
          .from('settings')
          .update({ org_name: org_name.trim() })
          .eq('id', 1)
          .select()
          .single(),
      ) as Settings
    },
    onSuccess: (data) => {
      qc.setQueryData(settingsKeys.all, data)
    },
  })
}

