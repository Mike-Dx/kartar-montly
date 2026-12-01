import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Calendar,
  Check,
  MapPin,
  Pencil,
  Plus,
  Save,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import { DatePicker } from '@/components/DatePicker'
import { EmptyState } from '@/components/EmptyState'
import { RichTextEditor, RichTextView } from '@/components/RichTextEditor'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/features/auth/AuthProvider'
import { EventFormDialog } from '@/features/events/EventFormDialog'
import { useEvents } from '@/hooks/useEvents'
import {
  useAddGuest,
  useAddNote,
  useDeleteGuest,
  useDeleteMeeting,
  useDeleteNote,
  useMeeting,
  useMeetingAttendance,
  useMeetingGuests,
  useMeetingNotes,
  useReorderNotes,
  useUpdateMeeting,
  useUpdateNote,
  useUpsertAttendance,
} from '@/hooks/useMeetings'
import { useMembers } from '@/hooks/useMembers'
import { formatTanggal } from '@/lib/format'
import type { MeetingNote } from '@/types/models'

export function MeetingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { isAdmin, member: me } = useAuth()

  const { data: meeting, isLoading } = useMeeting(id)
  const { data: members = [] } = useMembers(isAdmin)
  const { data: attendance = [] } = useMeetingAttendance(id)
  const { data: guests = [] } = useMeetingGuests(id)
  const { data: notes = [] } = useMeetingNotes(id)
  const { data: linkedEvents = [] } = useEvents(id)

  const updateMeeting = useUpdateMeeting()
  const deleteMeeting = useDeleteMeeting()
  const upsertAttendance = useUpsertAttendance(id ?? '')
  const addGuest = useAddGuest(id ?? '')
  const deleteGuest = useDeleteGuest(id ?? '')
  const addNote = useAddNote(id ?? '')
  const updateNote = useUpdateNote(id ?? '')
  const deleteNote = useDeleteNote(id ?? '')
  const reorderNotes = useReorderNotes(id ?? '')

  // Attendance draft (member_id -> present)
  const [attDraft, setAttDraft] = useState<Record<string, boolean>>({})
  const [attDirty, setAttDirty] = useState(false)
  const [guestName, setGuestName] = useState('')

  // Minutes draft
  const [minutesDraft, setMinutesDraft] = useState('')
  const [minutesDirty, setMinutesDirty] = useState(false)

  // Key notes state
  const [newNote, setNewNote] = useState('')
  const [editingNote, setEditingNote] = useState<MeetingNote | null>(null)
  const [editingNoteText, setEditingNoteText] = useState('')

  // Edit meeting dialog / delete / event dialog
  const [editOpen, setEditOpen] = useState(false)
  const [editDate, setEditDate] = useState('')
  const [editLoc, setEditLoc] = useState('')
  const [editAgenda, setEditAgenda] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [eventOpen, setEventOpen] = useState(false)

  // Active members as of the meeting date, plus anyone already recorded on this meeting.
  const eligibleMembers = useMemo(() => {
    if (!meeting) return []
    const recordedIds = new Set(attendance.map((a) => a.member_id))
    return members.filter(
      (m) =>
        recordedIds.has(m.id) ||
        m.is_active ||
        (m.inactive_at !== null && m.inactive_at >= meeting.date),
    )
  }, [members, meeting, attendance])

  useEffect(() => {
    const map: Record<string, boolean> = {}
    for (const m of eligibleMembers) map[m.id] = false
    for (const a of attendance) map[a.member_id] = a.present
    setAttDraft(map)
    setAttDirty(false)
  }, [attendance, eligibleMembers])

  useEffect(() => {
    setMinutesDraft(meeting?.minutes_html ?? '')
    setMinutesDirty(false)
  }, [meeting?.minutes_html])

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (!meeting) {
    return (
      <EmptyState
        title="Pertemuan tidak ditemukan"
        action={
          <Button variant="outline" asChild>
            <Link to="/pertemuan">Kembali</Link>
          </Button>
        }
      />
    )
  }

  const presentCount = Object.values(attDraft).filter(Boolean).length
  const myAttendance = attendance.find((a) => a.member_id === me?.id)

  const handleSaveAttendance = async () => {
    const rows = eligibleMembers.map((m) => ({
      member_id: m.id,
      present: Boolean(attDraft[m.id]),
    }))
    await upsertAttendance.mutateAsync(rows)
    setAttDirty(false)
    toast.success('Daftar hadir disimpan')
  }

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!guestName.trim()) return
    await addGuest.mutateAsync(guestName)
    setGuestName('')
    toast.success('Tamu ditambahkan')
  }

  const handleSaveMinutes = async () => {
    await updateMeeting.mutateAsync({ id: meeting.id, minutes_html: minutesDraft })
    setMinutesDirty(false)
    toast.success('Notulen disimpan')
  }

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newNote.trim()) return
    const nextOrder = notes.length > 0 ? Math.max(...notes.map((n) => n.sort_order)) + 1 : 0
    await addNote.mutateAsync({ content: newNote, sort_order: nextOrder })
    setNewNote('')
    toast.success('Catatan ditambahkan')
  }

  const moveNote = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= notes.length) return
    const ids = notes.map((n) => n.id)
    ;[ids[idx], ids[target]] = [ids[target], ids[idx]]
    await reorderNotes.mutateAsync(ids)
  }

  const openEditMeeting = () => {
    setEditDate(meeting.date)
    setEditLoc(meeting.location ?? '')
    setEditAgenda(meeting.agenda ?? '')
    setEditOpen(true)
  }

  const handleUpdateMeeting = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editDate) return
    await updateMeeting.mutateAsync({
      id: meeting.id,
      date: editDate,
      location: editLoc.trim() || null,
      agenda: editAgenda.trim() || null,
    })
    toast.success('Info pertemuan diperbarui')
    setEditOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" className="-ml-2 h-7 px-2" asChild>
            <Link to="/pertemuan">
              <ArrowLeft className="mr-1 size-3.5" />
              Daftar Pertemuan
            </Link>
          </Button>
          <h1 className="text-xl font-semibold md:text-2xl">
            {formatTanggal(meeting.date, 'EEEE, d MMMM yyyy')}
          </h1>
          {meeting.location && (
            <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
              <MapPin className="size-4" />
              {meeting.location}
            </p>
          )}
          {meeting.agenda && <p className="text-sm">{meeting.agenda}</p>}
        </div>

        {isAdmin && (
          <div className="flex shrink-0 items-center gap-1">
            <Button variant="outline" size="sm" onClick={openEditMeeting}>
              <Pencil className="mr-1.5 size-3.5" />
              Edit
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="text-destructive size-4" />
            </Button>
          </div>
        )}
      </div>

      <Tabs defaultValue="attendance">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="attendance">Daftar Hadir</TabsTrigger>
          <TabsTrigger value="minutes">Notulen</TabsTrigger>
          <TabsTrigger value="notes">Catatan ({notes.length})</TabsTrigger>
          <TabsTrigger value="events">Acara ({linkedEvents.length})</TabsTrigger>
        </TabsList>

        {/* Attendance + Guests */}
        <TabsContent value="attendance" className="mt-4 space-y-4">
          {isAdmin ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="text-base">
                    Kehadiran Anggota ({presentCount}/{eligibleMembers.length})
                  </CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const allPresent = presentCount === eligibleMembers.length
                      const next: Record<string, boolean> = {}
                      for (const m of eligibleMembers) next[m.id] = !allPresent
                      setAttDraft(next)
                      setAttDirty(true)
                    }}
                  >
                    {presentCount === eligibleMembers.length ? 'Batal Semua' : 'Hadir Semua'}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void handleSaveAttendance()}
                    disabled={!attDirty || upsertAttendance.isPending}
                  >
                    <Save className="mr-1.5 size-3.5" />
                    {upsertAttendance.isPending ? 'Menyimpan...' : 'Simpan'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="divide-y p-0">
                {eligibleMembers.length === 0 ? (
                  <p className="text-muted-foreground p-4 text-sm">Belum ada anggota aktif.</p>
                ) : (
                  eligibleMembers.map((m) => {
                    const checked = Boolean(attDraft[m.id])
                    return (
                      <label
                        key={m.id}
                        className="hover:bg-accent/40 flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(v) => {
                              setAttDraft((prev) => ({ ...prev, [m.id]: Boolean(v) }))
                              setAttDirty(true)
                            }}
                          />
                          <span className="text-sm font-medium">{m.full_name}</span>
                          {!m.is_active && <Badge variant="outline">Nonaktif</Badge>}
                        </div>
                        <Badge variant={checked ? 'default' : 'secondary'}>
                          {checked ? 'Hadir' : 'Tidak Hadir'}
                        </Badge>
                      </label>
                    )
                  })
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Status Kehadiran Anda</CardTitle>
              </CardHeader>
              <CardContent>
                {myAttendance ? (
                  <Badge variant={myAttendance.present ? 'default' : 'secondary'}>
                    {myAttendance.present ? 'Hadir' : 'Tidak Hadir'}
                  </Badge>
                ) : (
                  <p className="text-muted-foreground text-sm">Belum dicatat.</p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Guests */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Tamu ({guests.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isAdmin && (
                <form onSubmit={handleAddGuest} className="flex gap-2">
                  <Input
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Nama tamu..."
                  />
                  <Button type="submit" size="sm" disabled={addGuest.isPending || !guestName.trim()}>
                    <UserPlus className="mr-1.5 size-4" />
                    Tambah
                  </Button>
                </form>
              )}
              {guests.length === 0 ? (
                <p className="text-muted-foreground text-sm">Tidak ada tamu tercatat.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {guests.map((g) => (
                    <Badge key={g.id} variant="secondary" className="gap-1 py-1 pr-1.5 pl-2.5 text-xs">
                      {g.name}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => void deleteGuest.mutateAsync(g.id)}
                          className="hover:text-destructive ml-0.5"
                          aria-label={`Hapus ${g.name}`}
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Minutes */}
        <TabsContent value="minutes" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <CardTitle className="text-base">Notulen Pertemuan</CardTitle>
              {isAdmin && (
                <Button
                  size="sm"
                  onClick={() => void handleSaveMinutes()}
                  disabled={!minutesDirty || updateMeeting.isPending}
                >
                  <Save className="mr-1.5 size-3.5" />
                  {updateMeeting.isPending ? 'Menyimpan...' : 'Simpan Notulen'}
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {isAdmin ? (
                <RichTextEditor
                  value={minutesDraft}
                  onChange={(html) => {
                    setMinutesDraft(html)
                    setMinutesDirty(true)
                  }}
                />
              ) : (
                <RichTextView html={meeting.minutes_html} />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Key Notes */}
        <TabsContent value="notes" className="mt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Catatan Penting</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isAdmin && (
                <form onSubmit={handleAddNote} className="flex gap-2">
                  <Input
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Tambah poin catatan penting..."
                  />
                  <Button type="submit" size="sm" disabled={addNote.isPending || !newNote.trim()}>
                    <Plus className="mr-1 size-4" />
                    Tambah
                  </Button>
                </form>
              )}

              {notes.length === 0 ? (
                <p className="text-muted-foreground text-sm">Belum ada catatan penting.</p>
              ) : (
                <ul className="divide-y rounded-md border">
                  {notes.map((n, idx) => (
                    <li key={n.id} className="flex items-start justify-between gap-2 p-3">
                      {editingNote?.id === n.id ? (
                        <div className="flex flex-1 gap-2">
                          <Input
                            value={editingNoteText}
                            onChange={(e) => setEditingNoteText(e.target.value)}
                          />
                          <Button
                            size="icon-sm"
                            onClick={async () => {
                              if (!editingNoteText.trim()) return
                              await updateNote.mutateAsync({ id: n.id, content: editingNoteText })
                              setEditingNote(null)
                              toast.success('Catatan diperbarui')
                            }}
                          >
                            <Check className="size-4" />
                          </Button>
                          <Button size="icon-sm" variant="ghost" onClick={() => setEditingNote(null)}>
                            <X className="size-4" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start gap-2.5 text-sm">
                            <span className="text-muted-foreground mt-0.5 text-xs font-medium">
                              {idx + 1}.
                            </span>
                            <span>{n.content}</span>
                          </div>
                          {isAdmin && (
                            <div className="flex shrink-0 items-center gap-0.5">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                disabled={idx === 0}
                                onClick={() => void moveNote(idx, -1)}
                              >
                                <ArrowUp className="size-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                disabled={idx === notes.length - 1}
                                onClick={() => void moveNote(idx, 1)}
                              >
                                <ArrowDown className="size-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => {
                                  setEditingNote(n)
                                  setEditingNoteText(n.content)
                                }}
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={async () => {
                                  await deleteNote.mutateAsync(n.id)
                                  toast.success('Catatan dihapus')
                                }}
                              >
                                <Trash2 className="text-destructive size-3.5" />
                              </Button>
                            </div>
                          )}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Linked Events */}
        <TabsContent value="events" className="mt-4 space-y-3">
          {isAdmin && (
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setEventOpen(true)}>
                <Plus className="mr-1.5 size-4" />
                Tambah Acara dari Pertemuan Ini
              </Button>
            </div>
          )}
          {linkedEvents.length === 0 ? (
            <EmptyState title="Belum ada acara dari pertemuan ini" />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {linkedEvents.map((ev) => (
                <Card key={ev.id}>
                  <CardContent className="space-y-1 p-4">
                    <p className="font-medium">{ev.title}</p>
                    <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                      <Calendar className="size-3.5" />
                      {formatTanggal(ev.date, 'EEEE, d MMMM yyyy')}
                      {ev.location ? ` · ${ev.location}` : ''}
                    </p>
                    {ev.description && (
                      <p className="text-muted-foreground text-sm">{ev.description}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Edit Meeting Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Pertemuan</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateMeeting} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="em-date">Tanggal</Label>
              <DatePicker
                id="em-date"
                value={editDate}
                onChange={setEditDate}
                sheetTitle="Tanggal Pertemuan"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="em-loc">Tempat / Tuan Rumah</Label>
              <Input id="em-loc" value={editLoc} onChange={(e) => setEditLoc(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="em-agenda">Agenda</Label>
              <Textarea
                id="em-agenda"
                rows={3}
                value={editAgenda}
                onChange={(e) => setEditAgenda(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={updateMeeting.isPending}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Meeting Confirm */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus pertemuan?</AlertDialogTitle>
            <AlertDialogDescription>
              Daftar hadir, tamu, dan catatan pertemuan ini juga akan dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                await deleteMeeting.mutateAsync(meeting.id)
                toast.success('Pertemuan dihapus')
                navigate('/pertemuan', { replace: true })
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add Event linked to this meeting */}
      <EventFormDialog
        open={eventOpen}
        onOpenChange={setEventOpen}
        defaultMeetingId={meeting.id}
      />
    </div>
  )
}

