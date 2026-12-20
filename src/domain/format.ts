import type { Currency } from '../types'

const NBSP = '\u00A0'
const SYMBOLS: Record<Currency, string> = { RUB: '₽' }

const group = (n: number) => Math.trunc(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)

/** Копейки -> «131 786 ₽» (или «1 234,50 ₽», если есть копейки). Неразрывные пробелы. */
export function formatMoney(kopecks: number, currency: Currency = 'RUB'): string {
  const abs = Math.abs(Math.round(kopecks))
  const rub = Math.floor(abs / 100)
  const kop = abs % 100
  const sign = kopecks < 0 ? '−' : ''
  const frac = kop === 0 ? '' : `,${kop.toString().padStart(2, '0')}`
  return `${sign}${group(rub)}${frac}${NBSP}${SYMBOLS[currency]}`
}

export function formatNumber(value: number): string {
  return group(value)
}

const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** ISO-дата (YYYY-MM-DD) -> «1 декабря 2026 г.». Пустые и некорректные значения -> «—». */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(`${iso}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? '—' : `${dateFmt.format(d).replace(/\sг\.$/, '')} г.`
}
