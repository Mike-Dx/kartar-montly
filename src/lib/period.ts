export const TIMEZONE = 'Asia/Jakarta'

export type PeriodType = 'bulanan' | 'tahunan' | 'sekali' | 'sukarela'

const partsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Calendar parts (year, month 1-12, day) of an instant, in WIB. */
export function wibParts(date: Date = new Date()): { year: number; month: number; day: number } {
  const parts = partsFmt.formatToParts(date)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  return { year: get('year'), month: get('month'), day: get('day') }
}

/** Today's date in WIB as "YYYY-MM-DD". */
export function todayWIB(date: Date = new Date()): string {
  const { year, month, day } = wibParts(date)
  return `${year}-${pad(month)}-${pad(day)}`
}

/** A Date whose local calendar fields equal the current WIB wall clock date. */
export function nowWIB(date: Date = new Date()): Date {
  const { year, month, day } = wibParts(date)
  return new Date(year, month - 1, day)
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/**
 * Period key for a date (string "YYYY-MM-DD" or Date, interpreted in WIB).
 * bulanan -> "YYYY-MM", tahunan -> "YYYY", sekali -> "once", sukarela -> "sukarela".
 */
export function periodKey(date: string | Date, type: PeriodType): string {
  let year: number
  let month: number
  if (typeof date === 'string') {
    year = Number(date.slice(0, 4))
    month = Number(date.slice(5, 7))
  } else {
    ;({ year, month } = wibParts(date))
  }
  switch (type) {
    case 'bulanan':
      return `${year}-${pad(month)}`
    case 'tahunan':
      return String(year)
    case 'sekali':
      return 'once'
    case 'sukarela':
      return 'sukarela'
  }
}

/** Human label for a period key: "2026-11" -> "November 2026". */
export function periodLabel(key: string): string {
  if (key === 'once') return 'Sekali bayar'
  if (key === 'sukarela') return 'Sukarela'
  if (/^\d{4}-\d{2}$/.test(key)) {
    const [y, m] = key.split('-').map(Number)
    const month = new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(new Date(2000, m - 1, 1))
    return `${month} ${y}`
  }
  return key
}

/** All month keys "YYYY-01".."YYYY-12" for a year. */
export function monthKeysOfYear(year: number): string[] {
  return Array.from({ length: 12 }, (_, i) => `${year}-${pad(i + 1)}`)
}

