import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildInvoiceDocument, buildOrderView, scenarios } from './order'
import { formatMoney } from './format'
import type { PaymentStatus } from '../types'

const view = (n: number, o: PaymentStatus | null = null) => buildOrderView(`scenario-${n}`, o)
const plain = (s: string) => s.replace(/\u00A0/g, ' ')
// Папка materials/ исключена из git; без неё сверка с исходными материалами пропускается.
const hasMaterials = existsSync('materials/order.json')
const order = hasMaterials ? JSON.parse(readFileSync('materials/order.json', 'utf8')) : null

describe.skipIf(!hasMaterials)('соответствие материалам задания (materials/order.json)', () => {
  it('номер заявки, плательщик и валюта', () => {
    const v = view(2)
    expect(v.request.number).toBe(order.number)
    expect(v.payer.name).toBe(order.payer.name)
    expect(v.payer.inn).toBe(order.payer.inn)
    expect(v.totals.currency).toBe('RUB')
  })

  it('каждая подобранная позиция совпадает с order.json (названия, количество, цена, сумма, срок)', () => {
    const v = view(2)
    expect(v.products).toHaveLength(order.items.length)
    for (const item of order.items) {
      const row = v.products[item.id - 1]
      expect(row.originalName).toBe(item.clientName)
      expect(row.quantity).toBe(item.quantity)
      expect(row.unit).toBe(item.unit)
      if (item.status === 'matched') {
        expect(row.offer?.supplierProductName).toBe(item.supplierName)
        expect(row.offer?.sku).toBe(item.supplierSku)
        expect(row.offer?.unitPrice).toBe(item.unitPriceKopecks)
        expect(row.offer?.totalPrice).toBe(item.lineTotalKopecks)
        expect(row.offer?.shippingEta).toBe(item.shippingEta)
      } else {
        expect(row.offer).toBeNull()
        expect(row.status).toBe('pending')
      }
    }
  })

  it('итог 9 позиций = 131 786 ₽ = totalKopecks из order.json', () => {
    const t = view(2).totals
    expect(t.selectedAmount).toBe(13178600)
    expect(t.selectedAmount).toBe(order.totalKopecks)
    expect(plain(formatMoney(t.selectedAmount!))).toBe('131 786 ₽')
  })
})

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

  it('сценарий 2: 9/10, счёт DEMO-853933 на 9 позиций, не оплачен, итог не окончательный', () => {
    const v = view(2)
    expect(v.totals).toMatchObject({ selectedCount: 9, pendingCount: 1, isFinal: false, finalAmount: null })
    const pending = v.products.filter((p) => p.status === 'pending')
    expect(pending).toHaveLength(1)
    expect(pending[0].offer).toBeNull()
    expect(v.payment).toMatchObject({ status: 'awaiting', invoiceNumber: 'DEMO-853933', amountDue: 13178600, paidAmount: 0 })
    expect(v.invoice).toMatchObject({ available: true, includedCount: 9, totalCount: 10 })
    expect(v.invoice.source).toEqual({ type: 'file', url: '/materials/invoice-demo.pdf' })
    expect(v.excludedFromInvoice.map((p) => p.index)).toEqual([10])
  })

  it('сценарий 3: 10/10 (позиция 10 — модельные данные), новый счёт на все позиции', () => {
    const v = view(3)
    expect(v.totals.isFinal).toBe(true)
    expect(v.totals.finalAmount).toBe(13178600 + 4 * 142000)
    expect(v.products[9].offer?.modelled).toBe(true)
    expect(v.invoice).toMatchObject({ includedCount: 10, source: { type: 'generated' } })
    expect(v.excludedFromInvoice).toHaveLength(0)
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
})

describe('независимость статусов', () => {
  it('смена оплаты не меняет статус заявки и этапы', () => {
    for (const n of [2, 3]) {
      const a = view(n)
      for (const s of ['not_issued', 'awaiting', 'partial', 'confirmed', 'refunded'] as PaymentStatus[]) {
        const b = view(n, s)
        expect(b.requestStatus).toBe(a.requestStatus)
        expect(b.timeline).toEqual(a.timeline)
        expect(b.payment.status).toBe(s)
      }
    }
  })

  it('«Не выставлен» отключает счёт; остальные включают', () => {
    expect(view(3, 'not_issued').invoice.available).toBe(false)
    expect(view(3, 'not_issued').payment.invoiceNumber).toBeNull()
    for (const s of ['awaiting', 'partial', 'confirmed', 'refunded'] as PaymentStatus[]) {
      expect(view(3, s).invoice.available).toBe(true)
    }
  })

  it('готовый PDF отдаётся только пока статус совпадает с напечатанным в нём («не оплачено»)', () => {
    expect(view(2, 'awaiting').invoice.source?.type).toBe('file')
    expect(view(2, 'confirmed').invoice.source?.type).toBe('generated')
  })

  it('частичная оплата: половина суммы, остаток считается', () => {
    const p = view(3, 'partial').payment
    expect(p.paidAmount).toBe(6873300)
    expect(p.balance).toBe(13746600 - 6873300)
  })

  it('без счёта оплату переопределить нельзя', () => {
    const v = view(1, 'confirmed')
    expect(v.payment.status).toBe('not_issued')
    expect(v.paymentEditable).toBe(false)
  })
})

describe('счёт (данные для PDF)', () => {
  it('совпадает с интерфейсом для всех сценариев со счётом', () => {
    for (const n of [2, 3, 4, 5]) {
      const v = view(n)
      const doc = buildInvoiceDocument(v)!
      expect(doc.lines.reduce((s, l) => s + l.totalPrice, 0)).toBe(doc.totalAmount)
      expect(doc.totalAmount).toBe(v.payment.amountDue)
      expect(doc.invoiceNumber).toBe(v.payment.invoiceNumber)
      expect(doc.fileName).toBe(`${doc.invoiceNumber}.pdf`)
      expect(doc.lines.length + doc.excluded.length).toBe(10)
      for (const l of doc.lines) expect(l.totalPrice).toBe(l.quantity * l.unitPrice)
    }
  })

  it('суммы готового учебного PDF (materials/invoice-demo.pdf) совпадают с данными приложения', () => {
    // Проверено по тексту PDF: 9 позиций, «Итого к оплате: 131 786,00 руб.»
    const doc = buildInvoiceDocument(view(2))!
    expect(doc.lines).toHaveLength(9)
    expect(doc.totalAmount).toBe(13178600)
    expect(doc.invoiceNumber).toBe('DEMO-853933')
  })
})

describe('форматирование денег', () => {
  it('копейки показываются только когда они есть', () => {
    expect(plain(formatMoney(203800))).toBe('2 038 ₽')
    expect(plain(formatMoney(123450))).toBe('1 234,50 ₽')
  })
})
