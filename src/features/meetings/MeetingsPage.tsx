import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { CalendarClock, ChevronRight, MapPin, Plus } from 'lucide-react'
import { DatePicker } from '@/components/DatePicker'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/features/auth/AuthProvider'
import { useAttendanceRecap, useCreateMeeting, useMeetings } from '@/hooks/useMeetings'
import { formatTanggal } from '@/lib/format'
import { todayWIB, wibParts } from '@/lib/period'

const meetingSchema = z.object({
  date: z.string().min(1, 'Tanggal wajib diisi'),
  location: z.string().trim().optional(),
  agenda: z.string().trim().optional(),
})

type MeetingForm = z.infer<typeof meetingSchema>

export function MeetingsPage() {
  const { isAdmin } = useAuth()
  const { data: meetings = [], isLoading } = useMeetings()
  const createMeeting = useCreateMeeting()
  const [createOpen, setCreateOpen] = useState(false)

  const currentYear = wibParts().year
  const years = useMemo(() => {
    const ys = new Set<number>([currentYear])
    for (const m of meetings) ys.add(Number(m.date.slice(0, 4)))
    return Array.from(ys).sort((a, b) => b - a)
  }, [meetings, currentYear])

  const [recapYear, setRecapYear] = useState(String(currentYear))
  const { data: recap = [], isLoading: recapLoading } = useAttendanceRecap(
    `${recapYear}-01-01`,
    `${recapYear}-12-31`,
  )

  const form = useForm<MeetingForm>({
    resolver: zodResolver(meetingSchema),
    defaultValues: { date: todayWIB(), location: '', agenda: '' },
  })

  const onCreate = form.handleSubmit(async (values) => {
    await createMeeting.mutateAsync(values)
    toast.success('Pertemuan dibuat')
    form.reset({ date: todayWIB(), location: '', agenda: '' })
    setCreateOpen(false)
  })

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pertemuan"
        description="Jadwal pertemuan rutin, daftar hadir, dan notulen."
        action={
          isAdmin && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 size-4" />
              Buat Pertemuan
            </Button>
          )
        }
      />

      <Tabs defaultValue="list">
        <TabsList>
          <TabsTrigger value="list">Daftar Pertemuan</TabsTrigger>
          <TabsTrigger value="recap">Rekap Kehadiran</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="mt-4 space-y-3">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : meetings.length === 0 ? (
            <EmptyState
              title="Belum ada pertemuan"
              description={
                isAdmin ? 'Buat pertemuan pertama untuk mencatat kehadiran dan notulen.' : undefined
              }
            />
          ) : (
            <div className="space-y-2">
              {meetings.map((m) => (
                <Link key={m.id} to={`/pertemuan/${m.id}`} className="block">
                  <Card className="hover:bg-accent/40 transition-colors">
                    <CardContent className="flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <CalendarClock className="text-muted-foreground size-4" />
                            {formatTanggal(m.date, 'EEEE, d MMMM yyyy')}
                          </span>
                          {m.minutes_html && m.minutes_html !== '<p></p>' && (
                            <Badge variant="secondary">Ada Notulen</Badge>
                          )}
                        </div>
                        {m.location && (
                          <p className="text-muted-foreground flex items-center gap-1 text-xs">
                            <MapPin className="size-3.5 shrink-0" />
                            <span className="truncate">{m.location}</span>
                          </p>
                        )}
                        {m.agenda && (
                          <p className="text-muted-foreground line-clamp-1 text-sm">{m.agenda}</p>
                        )}
                      </div>
                      <ChevronRight className="text-muted-foreground size-4 shrink-0" />
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="recap" className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-muted-foreground text-sm">
              {isAdmin ? 'Rekap kehadiran seluruh anggota' : 'Rekap kehadiran Anda'}
            </p>
            <Select value={recapYear} onValueChange={setRecapYear}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    Tahun {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {recapLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : recap.length === 0 ? (
            <EmptyState title={`Belum ada data kehadiran di tahun ${recapYear}`} />
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama</TableHead>
                    <TableHead className="text-right">Hadir</TableHead>
                    <TableHead className="text-right">Persentase</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recap.map((r) => (
                    <TableRow key={r.member_id}>
                      <TableCell className="font-medium">
                        {r.full_name}
                        {!r.is_active && (
                          <Badge variant="outline" className="ml-2">
                            Nonaktif
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {r.present} / {r.total}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {r.percentage !== null ? `${r.percentage}%` : '–'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Pertemuan</DialogTitle>
          </DialogHeader>
          <form onSubmit={onCreate} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="m-date">Tanggal</Label>
              <Controller
                control={form.control}
                name="date"
                render={({ field }) => (
                  <DatePicker
                    id="m-date"
                    value={field.value}
                    onChange={field.onChange}
                    sheetTitle="Tanggal Pertemuan"
                    aria-invalid={!!form.formState.errors.date}
                    required
                  />
                )}
              />
              {form.formState.errors.date && (
                <p className="text-destructive text-xs">{form.formState.errors.date.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m-loc">Tempat / Tuan Rumah</Label>
              <Input id="m-loc" placeholder="Rumah Mas Budi / Balai RT" {...form.register('location')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m-agenda">Agenda</Label>
              <Textarea id="m-agenda" rows={3} placeholder="Pembahasan..." {...form.register('agenda')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={createMeeting.isPending}>
                {createMeeting.isPending ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

