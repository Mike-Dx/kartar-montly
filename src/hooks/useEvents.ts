import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { unwrap } from '@/lib/unwrap'
import type { EventItem } from '@/types/models'

export const eventKeys = {
  all: ['events'] as const,
  byMeeting: (meetingId: string) => ['events', 'meeting', meetingId] as const,
}

export function useEvents(meetingId?: string) {
  return useQuery({
    queryKey: meetingId ? eventKeys.byMeeting(meetingId) : eventKeys.all,
    queryFn: async () => {
      let q = supabase.from('events').select('*').order('date', { ascending: true })
      if (meetingId) q = q.eq('meeting_id', meetingId)
      const data = unwrap(await q)
      return (data ?? []) as EventItem[]
    },
  })
}

export interface EventInput {
  title: string
  date: string
  location?: string | null
  description?: string | null
  meeting_id?: string | null
}

export function useCreateEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: EventInput) => {
      return unwrap(
        await supabase
          .from('events')
          .insert({
            title: input.title.trim(),
            date: input.date,
            location: input.location?.trim() || null,
            description: input.description?.trim() || null,
            meeting_id: input.meeting_id || null,
          })
          .select()
          .single(),
      ) as EventItem
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['events'] }),
  })
}

export function useUpdateEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: EventInput & { id: string }) => {
      return unwrap(
        await supabase
          .from('events')
          .update({
            title: input.title.trim(),
            date: input.date,
            location: input.location?.trim() || null,
            description: input.description?.trim() || null,
            meeting_id: input.meeting_id || null,
          })
          .eq('id', id)
          .select()
          .single(),
      ) as EventItem
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['events'] }),
  })
}

export function useDeleteEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('events').delete().eq('id', id))
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['events'] }),
  })
}

