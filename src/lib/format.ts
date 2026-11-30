import { format } from 'date-fns'
import { id } from 'date-fns/locale'

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

/** 150000 -> "Rp 150.000" */
export function formatRupiah(value: number | string | null | undefined): string {
  const n = typeof value === 'string' ? Number(value) : (value ?? 0)
  // Intl inserts a non-breaking space; normalize to a regular space.
  return rupiah.format(Number.isFinite(n) ? n : 0).replace(/\u00a0/g, ' ')
}

/** Parse an ISO date (YYYY-MM-DD) as a local calendar date, not UTC. */
export function parseDateOnly(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** "2026-11-30" -> "30 November 2026" (or custom pattern). */
export function formatTanggal(
  value: string | Date | null | undefined,
  pattern = 'd MMMM yyyy',
): string {
  if (!value) return '–'
  const date = typeof value === 'string' && value.length <= 10 ? parseDateOnly(value) : new Date(value)
  return format(date, pattern, { locale: id })
}

/** Short month name in Indonesian for a 1-based month. */
export function namaBulan(month: number, short = false): string {
  return format(new Date(2000, month - 1, 1), short ? 'MMM' : 'MMMM', { locale: id })
}

