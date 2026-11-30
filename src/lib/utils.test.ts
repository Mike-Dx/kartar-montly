import { describe, expect, it } from 'vitest'
import { formatRupiah, formatTanggal } from './format'
import { monthKeysOfYear, periodKey, periodLabel, todayWIB } from './period'

describe('formatRupiah', () => {
  it('formats integers with dot separators', () => {
    expect(formatRupiah(150000)).toBe('Rp 150.000')
    expect(formatRupiah('25000')).toBe('Rp 25.000')
    expect(formatRupiah(null)).toBe('Rp 0')
  })
})

describe('formatTanggal', () => {
  it('formats date-only strings in Indonesian', () => {
    expect(formatTanggal('2026-11-30')).toBe('30 November 2026')
    expect(formatTanggal('2026-08-17', 'EEEE, d MMM yyyy')).toBe('Senin, 17 Agt 2026')
    expect(formatTanggal(null)).toBe('–')
  })
})

describe('period utils', () => {
  it('computes keys per type', () => {
    expect(periodKey('2026-03-15', 'bulanan')).toBe('2026-03')
    expect(periodKey('2026-03-15', 'tahunan')).toBe('2026')
    expect(periodKey('2026-03-15', 'sekali')).toBe('once')
    expect(periodKey('2026-03-15', 'sukarela')).toBe('sukarela')
  })

  it('uses WIB for Date instances', () => {
    // 2026-12-31T18:00Z is 2027-01-01 01:00 WIB
    const d = new Date('2026-12-31T18:00:00Z')
    expect(periodKey(d, 'bulanan')).toBe('2027-01')
    expect(todayWIB(d)).toBe('2027-01-01')
  })

  it('labels keys', () => {
    expect(periodLabel('2026-11')).toBe('November 2026')
    expect(periodLabel('2026')).toBe('2026')
    expect(periodLabel('once')).toBe('Sekali bayar')
  })

  it('lists month keys', () => {
    const keys = monthKeysOfYear(2026)
    expect(keys).toHaveLength(12)
    expect(keys[0]).toBe('2026-01')
    expect(keys[11]).toBe('2026-12')
  })
})

