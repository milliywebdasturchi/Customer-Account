import type { Currency } from '../types'

const NBSP = '\u00A0'
const SYMBOLS: Record<Currency, string> = { INR: '₹' }

/** 131786 -> «131 786 ₹» (неразрывные пробелы, целые рупии). */
export function formatMoney(amount: number, currency: Currency = 'INR'): string {
  const digits = Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
  return `${digits}${NBSP}${SYMBOLS[currency]}`
}

export function formatNumber(value: number): string {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
}

const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const shortDateFmt = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })

/** ISO-дата (YYYY-MM-DD) -> «1 декабря 2026 г.». Некорректные значения не ломают интерфейс. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(`${iso}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? '—' : `${dateFmt.format(d).replace(/\sг\.$/, '')} г.`
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(`${iso}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? '—' : shortDateFmt.format(d)
}
