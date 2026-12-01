import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { DatePicker } from '@/components/DatePicker'
import { Button } from '@/components/ui/button'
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
import { Textarea } from '@/components/ui/textarea'
import { useCreateEvent, useUpdateEvent } from '@/hooks/useEvents'
import { useMeetings } from '@/hooks/useMeetings'
import { formatTanggal } from '@/lib/format'
import { todayWIB } from '@/lib/period'
import type { EventItem } from '@/types/models'

const schema = z.object({
  title: z.string().trim().min(1, 'Judul acara wajib diisi'),
  date: z.string().min(1, 'Tanggal wajib diisi'),
  location: z.string().trim().optional(),
  description: z.string().trim().optional(),
  meeting_id: z.string().optional(),
})

type EventFormValues = z.infer<typeof schema>

interface EventFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial?: EventItem | null
  defaultMeetingId?: string
}

export function EventFormDialog({
  open,
  onOpenChange,
  initial,
  defaultMeetingId,
}: EventFormDialogProps) {
  const { data: meetings = [] } = useMeetings()
  const createEvent = useCreateEvent()
  const updateEvent = useUpdateEvent()

  const form = useForm<EventFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      date: todayWIB(),
      location: '',
      description: '',
      meeting_id: defaultMeetingId ?? '',
    },
  })

  useEffect(() => {
    if (!open) return
    form.reset({
      title: initial?.title ?? '',
      date: initial?.date ?? todayWIB(),
      location: initial?.location ?? '',
      description: initial?.description ?? '',
      meeting_id: initial?.meeting_id ?? defaultMeetingId ?? '',
    })
  }, [open, initial, defaultMeetingId, form])

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      title: values.title,
      date: values.date,
      location: values.location || null,
      description: values.description || null,
      meeting_id: values.meeting_id || null,
    }
    if (initial) {
      await updateEvent.mutateAsync({ id: initial.id, ...payload })
      toast.success('Acara diperbarui')
    } else {
      await createEvent.mutateAsync(payload)
      toast.success('Acara ditambahkan')
    }
    onOpenChange(false)
  })

  const pending = createEvent.isPending || updateEvent.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit Acara Penting' : 'Tambah Acara Penting'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="ev-title">Judul Acara</Label>
            <Input id="ev-title" {...form.register('title')} />
            {form.formState.errors.title && (
              <p className="text-destructive text-xs">{form.formState.errors.title.message}</p>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ev-date">Tanggal</Label>
              <Controller
                control={form.control}
                name="date"
                render={({ field }) => (
                  <DatePicker
                    id="ev-date"
                    value={field.value}
                    onChange={field.onChange}
                    sheetTitle="Tanggal Acara"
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
              <Label htmlFor="ev-loc">Lokasi</Label>
              <Input id="ev-loc" placeholder="Balai RW / Lapangan" {...form.register('location')} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Asal Pertemuan (opsional)</Label>
            <Select
              value={form.watch('meeting_id') || 'none'}
              onValueChange={(v) => form.setValue('meeting_id', v === 'none' ? '' : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Tidak terkait pertemuan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tidak terkait pertemuan</SelectItem>
                {meetings.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {formatTanggal(m.date, 'd MMM yyyy')}
                    {m.location ? ` · ${m.location}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-desc">Keterangan</Label>
            <Textarea id="ev-desc" rows={3} {...form.register('description')} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

