import { useState } from 'react'
import { format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import { CalendarIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useIsMobile } from '@/hooks/useIsMobile'
import { formatTanggal, parseDateOnly } from '@/lib/format'
import { nowWIB, todayWIB } from '@/lib/period'
import { cn } from '@/lib/utils'

export interface DatePickerProps {
  /** ISO date string "YYYY-MM-DD" or empty string */
  value: string
  /** Called with ISO date string "YYYY-MM-DD" (or "" when cleared) */
  onChange: (value: string) => void
  id?: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
  /** date-fns display pattern, default 'd MMMM yyyy' */
  displayFormat?: string
  /** Optional title shown in the mobile bottom sheet header */
  sheetTitle?: string
  className?: string
  'aria-invalid'?: boolean
}

function parseIsoDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const date = parseDateOnly(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

export function DatePicker({
  value,
  onChange,
  id,
  placeholder = 'Pilih tanggal',
  disabled = false,
  required = false,
  displayFormat = 'd MMMM yyyy',
  sheetTitle = 'Pilih Tanggal',
  className,
  'aria-invalid': ariaInvalid,
}: DatePickerProps) {
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)
  const selected = parseIsoDate(value)
  const [month, setMonth] = useState<Date>(() => selected ?? nowWIB())

  const today = nowWIB()
  const startMonth = new Date(2000, 0)
  const endMonth = new Date(today.getFullYear() + 5, 11)

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setMonth(selected ?? nowWIB())
    }
    setOpen(nextOpen)
  }

  function handleSelect(date: Date | undefined) {
    if (!date) {
      if (!required) {
        onChange('')
        setOpen(false)
      }
      return
    }
    onChange(format(date, 'yyyy-MM-dd'))
    setOpen(false)
  }

  function handleSelectToday() {
    const iso = todayWIB()
    onChange(iso)
    setMonth(nowWIB())
    setOpen(false)
  }

  function handleClear() {
    onChange('')
    setOpen(false)
  }

  const trigger = (
    <Button
      id={id}
      type="button"
      variant="outline"
      disabled={disabled}
      aria-invalid={ariaInvalid}
      className={cn(
        'h-8 w-full justify-start gap-2 rounded-lg border-input bg-transparent px-2.5 text-left text-sm font-normal shadow-none hover:bg-transparent dark:bg-input/30 dark:hover:bg-input/50',
        !selected && 'text-muted-foreground',
        className,
      )}
    >
      <CalendarIcon className="text-muted-foreground size-4 shrink-0" />
      <span className="truncate">
        {selected ? formatTanggal(value, displayFormat) : placeholder}
      </span>
    </Button>
  )

  const calendarContent = (
    <>
      <Calendar
        mode="single"
        locale={idLocale}
        selected={selected}
        onSelect={handleSelect}
        month={month}
        onMonthChange={setMonth}
        today={today}
        captionLayout="dropdown"
        startMonth={startMonth}
        endMonth={endMonth}
        className={cn(
          'mx-auto bg-transparent',
          isMobile && 'w-full p-0 [--cell-size:--spacing(10)]',
        )}
      />
      <div className="flex items-center justify-between gap-2 border-t pt-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          disabled={!selected}
          onClick={handleClear}
        >
          Hapus
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleSelectToday}
        >
          Hari Ini
        </Button>
      </div>
    </>
  )

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent
          side="bottom"
          className="rounded-t-2xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2"
        >
          <SheetHeader className="p-0 pb-2 text-left">
            <SheetTitle>{sheetTitle}</SheetTitle>
            <SheetDescription className="sr-only">
              Pilih tanggal dari kalender
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-2">{calendarContent}</div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Popover modal open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2.5">
        {calendarContent}
      </PopoverContent>
    </Popover>
  )
}
