import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { unwrap } from '@/lib/unwrap'
import type {
  Attendance,
  AttendanceRecapRow,
  Meeting,
  MeetingGuest,
  MeetingNote,
} from '@/types/models'

export const meetingKeys = {
  all: ['meetings'] as const,
  detail: (id: string) => ['meetings', id] as const,
  attendance: (id: string) => ['meetings', id, 'attendance'] as const,
  guests: (id: string) => ['meetings', id, 'guests'] as const,
  notes: (id: string) => ['meetings', id, 'notes'] as const,
  recap: (from: string, to: string) => ['attendance_recap', from, to] as const,
}

export function useMeetings() {
  return useQuery({
    queryKey: meetingKeys.all,
    queryFn: async () => {
      const data = unwrap(
        await supabase
          .from('meetings')
          .select('*')
          .order('date', { ascending: false })
          .order('created_at', { ascending: false }),
      )
      return (data ?? []) as Meeting[]
    },
  })
}

export function useMeeting(id: string | undefined) {
  return useQuery({
    queryKey: meetingKeys.detail(id ?? ''),
    enabled: !!id,
    queryFn: async () => {
      const data = unwrap(
        await supabase.from('meetings').select('*').eq('id', id!).maybeSingle(),
      )
      return data as Meeting | null
    },
  })
}

export function useCreateMeeting() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { date: string; location?: string | null; agenda?: string | null }) => {
      return unwrap(
        await supabase
          .from('meetings')
          .insert({
            date: input.date,
            location: input.location?.trim() || null,
            agenda: input.agenda?.trim() || null,
          })
          .select()
          .single(),
      ) as Meeting
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: meetingKeys.all }),
  })
}

export function useUpdateMeeting() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      id: string
      date?: string
      location?: string | null
      agenda?: string | null
      minutes_html?: string | null
    }) => {
      const { id, ...patch } = input
      return unwrap(
        await supabase.from('meetings').update(patch).eq('id', id).select().single(),
      ) as Meeting
    },
    onSuccess: (m) => {
      void qc.invalidateQueries({ queryKey: meetingKeys.all })
      qc.setQueryData(meetingKeys.detail(m.id), m)
    },
  })
}

export function useDeleteMeeting() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('meetings').delete().eq('id', id))
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: meetingKeys.all }),
  })
}

export function useMeetingAttendance(meetingId: string | undefined) {
  return useQuery({
    queryKey: meetingKeys.attendance(meetingId ?? ''),
    enabled: !!meetingId,
    queryFn: async () => {
      const data = unwrap(
        await supabase.from('attendance').select('*').eq('meeting_id', meetingId!),
      )
      return (data ?? []) as Attendance[]
    },
  })
}

export function useUpsertAttendance(meetingId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (rows: Array<{ member_id: string; present: boolean }>) => {
      const payload = rows.map((r) => ({ meeting_id: meetingId, ...r }))
      unwrap(
        await supabase
          .from('attendance')
          .upsert(payload, { onConflict: 'meeting_id,member_id' }),
      )
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: meetingKeys.attendance(meetingId) })
      void qc.invalidateQueries({ queryKey: ['attendance_recap'] })
    },
  })
}

export function useMeetingGuests(meetingId: string | undefined) {
  return useQuery({
    queryKey: meetingKeys.guests(meetingId ?? ''),
    enabled: !!meetingId,
    queryFn: async () => {
      const data = unwrap(
        await supabase
          .from('meeting_guests')
          .select('*')
          .eq('meeting_id', meetingId!)
          .order('name'),
      )
      return (data ?? []) as MeetingGuest[]
    },
  })
}

export function useAddGuest(meetingId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      return unwrap(
        await supabase
          .from('meeting_guests')
          .insert({ meeting_id: meetingId, name: name.trim() })
          .select()
          .single(),
      ) as MeetingGuest
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: meetingKeys.guests(meetingId) }),
  })
}

export function useDeleteGuest(meetingId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('meeting_guests').delete().eq('id', id))
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: meetingKeys.guests(meetingId) }),
  })
}

export function useMeetingNotes(meetingId: string | undefined) {
  return useQuery({
    queryKey: meetingKeys.notes(meetingId ?? ''),
    enabled: !!meetingId,
    queryFn: async () => {
      const data = unwrap(
        await supabase
          .from('meeting_notes')
          .select('*')
          .eq('meeting_id', meetingId!)
          .order('sort_order', { ascending: true }),
      )
      return (data ?? []) as MeetingNote[]
    },
  })
}

export function useAddNote(meetingId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ content, sort_order }: { content: string; sort_order: number }) => {
      return unwrap(
        await supabase
          .from('meeting_notes')
          .insert({ meeting_id: meetingId, content: content.trim(), sort_order })
          .select()
          .single(),
      ) as MeetingNote
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: meetingKeys.notes(meetingId) }),
  })
}

export function useUpdateNote(meetingId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, content, sort_order }: { id: string; content?: string; sort_order?: number }) => {
      const patch: { content?: string; sort_order?: number } = {}
      if (content !== undefined) patch.content = content.trim()
      if (sort_order !== undefined) patch.sort_order = sort_order
      return unwrap(
        await supabase.from('meeting_notes').update(patch).eq('id', id).select().single(),
      ) as MeetingNote
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: meetingKeys.notes(meetingId) }),
  })
}

export function useDeleteNote(meetingId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('meeting_notes').delete().eq('id', id))
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: meetingKeys.notes(meetingId) }),
  })
}

export function useReorderNotes(meetingId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (orderedIds: string[]) => {
      await Promise.all(
        orderedIds.map((id, idx) =>
          supabase.from('meeting_notes').update({ sort_order: idx }).eq('id', id),
        ),
      )
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: meetingKeys.notes(meetingId) }),
  })
}

export function useAttendanceRecap(from: string, to: string) {
  return useQuery({
    queryKey: meetingKeys.recap(from, to),
    queryFn: async () => {
      const data = unwrap(
        await supabase.rpc('attendance_recap', { p_from: from, p_to: to }),
      )
      return (data ?? []) as AttendanceRecapRow[]
    },
  })
}
