import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Calendar, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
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
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/features/auth/AuthProvider'
import { useDeleteEvent, useEvents } from '@/hooks/useEvents'
import { EventFormDialog } from '@/features/events/EventFormDialog'
import { formatTanggal } from '@/lib/format'
import { todayWIB } from '@/lib/period'
import type { EventItem } from '@/types/models'

export function EventsPage() {
  const { isAdmin } = useAuth()
  const { data: events = [], isLoading } = useEvents()
  const deleteEvent = useDeleteEvent()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<EventItem | null>(null)
  const [deleting, setDeleting] = useState<EventItem | null>(null)

  const today = todayWIB()
  const upcoming = useMemo(
    () => events.filter((e) => e.date >= today),
    [events, today],
  )
  const past = useMemo(
    () => [...events.filter((e) => e.date < today)].reverse(),
    [events, today],
  )

  const renderList = (items: EventItem[], emptyTitle: string) => {
    if (isLoading) {
      return (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )
    }
    if (items.length === 0) {
      return <EmptyState title={emptyTitle} />
    }
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((ev) => (
          <Card key={ev.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
              <div className="min-w-0 space-y-1">
                <CardTitle className="text-base">{ev.title}</CardTitle>
                <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5" />
                    {formatTanggal(ev.date, 'EEEE, d MMMM yyyy')}
                  </span>
                  {ev.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {ev.location}
                    </span>
                  )}
                </div>
              </div>
              {isAdmin && (
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => {
                      setEditing(ev)
                      setFormOpen(true)
                    }}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" onClick={() => setDeleting(ev)}>
                    <Trash2 className="text-destructive size-3.5" />
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              {ev.description && (
                <p className="text-muted-foreground text-sm whitespace-pre-line">{ev.description}</p>
              )}
              {ev.meeting_id && (
                <Link to={`/pertemuan/${ev.meeting_id}`}>
                  <Badge variant="secondary" className="hover:bg-secondary/80">
                    Lihat pertemuan asal
                  </Badge>
                </Link>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Acara Penting"
        description="Agenda kegiatan yang telah direncanakan."
        action={
          isAdmin && (
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
            >
              <Plus className="mr-1.5 size-4" />
              Tambah Acara
            </Button>
          )
        }
      />

      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">Akan Datang ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="past">Sudah Lewat ({past.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming" className="mt-4">
          {renderList(upcoming, 'Belum ada acara mendatang')}
        </TabsContent>
        <TabsContent value="past" className="mt-4">
          {renderList(past, 'Belum ada riwayat acara')}
        </TabsContent>
      </Tabs>

      <EventFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        initial={editing}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus acara?</AlertDialogTitle>
            <AlertDialogDescription>
              Acara "{deleting?.title}" akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleting) return
                await deleteEvent.mutateAsync(deleting.id)
                toast.success('Acara dihapus')
                setDeleting(null)
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

