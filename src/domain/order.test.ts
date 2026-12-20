import { describe, expect, it } from 'vitest'
import { buildInvoiceDocument, buildOrderView, scenarios } from './order'
import { formatMoney } from './format'
import type { PaymentStatus } from '../types'

const view = (n: number, o: PaymentStatus | null = null) => buildOrderView(`scenario-${n}`, o)

describe('сценарии', () => {
  it('есть 5 сценариев, у каждого 10 позиций и 10 этапов', () => {
    expect(scenarios).toHaveLength(5)
    for (let i = 1; i <= 5; i++) {
      expect(view(i).products).toHaveLength(10)
      expect(view(i).timeline).toHaveLength(10)
    }
  })

  it('сценарий 1: 0/10, нет суммы и счёта', () => {
    const v = view(1)
    expect(v.totals.selectedCount).toBe(0)
    expect(v.totals.selectedAmount).toBeNull()
    expect(v.invoice.available).toBe(false)
    expect(v.payment.status).toBe('not_issued')
    expect(buildInvoiceDocument(v)).toBeNull()
  })

  it('сценарий 2: 9 выбранных ровно на 131 786 ₹, одна позиция без цены', () => {
    const v = view(2)
    expect(v.totals.selectedCount).toBe(9)
    expect(v.totals.pendingCount).toBe(1)
    expect(v.totals.selectedAmount).toBe(131786)
    expect(v.totals.isFinal).toBe(false)
    expect(v.totals.finalAmount).toBeNull()
    const pending = v.products.filter((p) => p.status === 'pending')
    expect(pending).toHaveLength(1)
    expect(pending[0].offer).toBeNull()
    expect(v.invoice.available).toBe(false)
    expect(formatMoney(131786).replace(/\u00A0/g, ' ')).toBe('131 786 ₹')
  })

  it('сценарий 3: итог 140 186 ₹, счёт доступен, оплата ожидается', () => {
    const v = view(3)
    expect(v.totals.isFinal).toBe(true)
    expect(v.totals.finalAmount).toBe(140186)
    expect(v.payment.status).toBe('awaiting')
    expect(v.invoice).toMatchObject({ available: true, fileName: 'INV-2026-00418.pdf' })
  })

  it('сценарии 4 и 5: оплата подтверждена, баланс 0', () => {
    for (const n of [4, 5]) {
      const v = view(n)
      expect(v.payment.status).toBe('confirmed')
      expect(v.payment.paidAmount).toBe(v.payment.amountDue)
      expect(v.payment.balance).toBe(0)
    }
    expect(view(4).requestStatus).toBe('in_progress')
    expect(view(5).requestStatus).toBe('completed')
  })

  it('данные платежей в JSON согласованы с суммой заказа', () => {
    expect(view(4).payment.paidAmount).toBe(view(4).totals.finalAmount)
  })
})

describe('независимость статусов', () => {
  it('смена оплаты не меняет статус заявки и этапы', () => {
    const a = view(3)
    for (const s of ['not_issued', 'awaiting', 'partial', 'confirmed', 'refunded'] as PaymentStatus[]) {
      const b = view(3, s)
      expect(b.requestStatus).toBe(a.requestStatus)
      expect(b.timeline).toEqual(a.timeline)
      expect(b.payment.status).toBe(s)
    }
  })

  it('статус «Не выставлен» отключает счёт; остальные включают', () => {
    expect(view(3, 'not_issued').invoice.available).toBe(false)
    expect(view(3, 'not_issued').payment.invoiceNumber).toBeNull()
    for (const s of ['awaiting', 'partial', 'confirmed', 'refunded'] as PaymentStatus[]) {
      expect(view(3, s).invoice.available).toBe(true)
    }
  })

  it('частичная оплата: оплачено половина, остаток считается', () => {
    const p = view(3, 'partial').payment
    expect(p.paidAmount).toBe(70093)
    expect(p.balance).toBe(140186 - 70093)
  })

  it('до подбора всех товаров оплату нельзя «выставить» переопределением', () => {
    const v = view(2, 'confirmed')
    expect(v.payment.status).toBe('not_issued')
    expect(v.invoice.available).toBe(false)
  })
})

describe('счёт (данные для PDF)', () => {
  it('совпадает с интерфейсом', () => {
    const v = view(3)
    const doc = buildInvoiceDocument(v)!
    expect(doc.lines).toHaveLength(10)
    expect(doc.lines.reduce((s, l) => s + l.totalPrice, 0)).toBe(doc.totalAmount)
    expect(doc.totalAmount).toBe(v.totals.finalAmount)
    expect(doc.invoiceNumber).toBe(v.payment.invoiceNumber)
    expect(doc.fileName).toBe(`${doc.invoiceNumber}.pdf`)
    for (const l of doc.lines) expect(l.totalPrice).toBe(l.quantity * l.unitPrice)
  })
})
