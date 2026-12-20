import companyJson from '../data/company.json'
import customersJson from '../data/customers.json'
import payersJson from '../data/payers.json'
import requestsJson from '../data/requests.json'
import productsJson from '../data/products.json'
import offersJson from '../data/offers.json'
import paymentsJson from '../data/payments.json'
import invoicesJson from '../data/invoices.json'
import stagesJson from '../data/timeline-stages.json'
import scenariosJson from '../data/scenarios.json'
import type {
  Company, Customer, DemoScenario, InvoiceAvailability, InvoiceDocument, InvoiceRecord, NextAction, OrderTotals,
  OrderView, Payer, Payment, PaymentStatus, PaymentView, ProductRow, Request, RequestedProduct, SupplierOffer,
  TimelineStageDef, TimelineStep,
} from '../types'
import { formatMoney } from './format'

/* Данные приводятся к типам в одном месте; остальной код работает только с типами. */
const company = companyJson as Company
const customers = customersJson as Customer[]
const payers = payersJson as Payer[]
const requests = requestsJson as Request[]
const requestedProducts = productsJson as RequestedProduct[]
const offers = offersJson as SupplierOffer[]
const payments = paymentsJson as Payment[]
const invoices = invoicesJson as InvoiceRecord[]
const stages = stagesJson as TimelineStageDef[]
export const scenarios = scenariosJson as DemoScenario[]

export const DEFAULT_REQUEST_ID = 'req-001'
/** Сценарий 2 — состояние из учебных материалов (9/10, счёт DEMO-853933, не оплачен). */
export const DEFAULT_SCENARIO_ID = 'scenario-2'

function must<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Нарушена целостность данных: не найден ${what}`)
  return value
}

/** Оплаченная сумма для выбранного статуса (демо-переопределение независимо от заявки), копейки. */
export function paidAmountFor(status: PaymentStatus, total: number | null): number {
  if (total === null) return 0
  switch (status) {
    case 'confirmed': return total
    case 'partial': return Math.round(total / 200) * 100 // половина, округлённая до рубля
    default: return 0
  }
}

export function buildProducts(requestId: string, scenario: DemoScenario): ProductRow[] {
  const items = requestedProducts.filter((p) => p.requestId === requestId)
  return items.map((p, i) => {
    const offer = scenario.selectedProducts.includes(p.id) ? offers.find((o) => o.productId === p.id) : undefined
    return {
      id: p.id,
      index: i + 1,
      originalName: p.originalName,
      quantity: p.quantity,
      unit: p.unit,
      status: offer ? scenario.offerStage : 'pending',
      offer: offer
        ? {
            supplierProductName: offer.supplierProductName,
            sku: offer.sku,
            unitPrice: offer.unitPrice,
            totalPrice: p.quantity * offer.unitPrice,
            shippingEta: offer.shippingEta,
            modelled: offer.modelled,
          }
        : null,
      namesDiffer: offer ? offer.supplierProductName.trim() !== p.originalName.trim() : false,
    }
  })
}

export function computeTotals(products: ProductRow[], currency: OrderTotals['currency']): OrderTotals {
  const selected = products.filter((p) => p.offer !== null && p.status !== 'unavailable')
  const pendingCount = products.length - selected.length
  const selectedAmount = selected.length === 0 ? null : selected.reduce((s, p) => s + (p.offer?.totalPrice ?? 0), 0)
  const isFinal = products.length > 0 && pendingCount === 0
  let longest: { eta: string; days: number } | null = null
  for (const p of selected) {
    const days = offers.find((o) => o.productId === p.id)?.etaDays ?? 0
    if (p.offer && (!longest || days > longest.days)) longest = { eta: p.offer.shippingEta, days }
  }
  return {
    currency, totalCount: products.length, selectedCount: selected.length, pendingCount, selectedAmount,
    isFinal, finalAmount: isFinal ? selectedAmount : null, longestEta: longest?.eta ?? null,
  }
}

function buildTimeline(scenario: DemoScenario): TimelineStep[] {
  return scenario.timeline.map((entry, i) => {
    const def = must(stages.find((s) => s.id === entry.stageId), `этап ${entry.stageId}`)
    return {
      id: def.id, position: i + 1, title: def.title, description: entry.note ?? def.description,
      status: entry.status, tone: def.currentTone, date: entry.date,
    }
  })
}

/** Счёт выставлен на подмножество позиций; все они должны быть подобраны в сценарии. */
function invoiceRows(invoice: InvoiceRecord, products: ProductRow[]): ProductRow[] {
  return invoice.productIds.map((id) => {
    const row = must(products.find((p) => p.id === id), `позиция ${id} счёта ${invoice.number}`)
    if (!row.offer) throw new Error(`Нарушена целостность данных: позиция ${id} в счёте ${invoice.number}, но не подобрана`)
    return row
  })
}

function buildPayment(base: Payment, invoice: InvoiceRecord | null, rows: ProductRow[], override: PaymentStatus | null, currency: OrderTotals['currency']): PaymentView {
  const status = invoice ? override ?? base.status : 'not_issued'
  const issued = invoice !== null && status !== 'not_issued'
  const amountDue = issued ? rows.reduce((s, r) => s + (r.offer?.totalPrice ?? 0), 0) : null
  const paidAmount = !issued ? 0 : override ? paidAmountFor(status, amountDue) : base.paidAmount
  return {
    status,
    invoiceNumber: issued ? invoice.number : null,
    amountDue,
    paidAmount,
    balance: amountDue === null ? null : status === 'refunded' ? 0 : Math.max(amountDue - paidAmount, 0),
    currency,
  }
}

function buildInvoiceAvailability(payment: PaymentView, invoice: InvoiceRecord | null, rows: ProductRow[], totals: OrderTotals): InvoiceAvailability {
  const none = { number: null, note: null, includedCount: 0, totalCount: totals.totalCount, source: null, fileName: null }
  if (!invoice) {
    return { ...none, available: false, reason: 'Счёт будет выставлен после подбора товаров.' }
  }
  if (payment.status === 'not_issued') {
    return { ...none, available: false, reason: 'Счёт не выставлен — статус оплаты «Не выставлен».' }
  }
  // Готовый учебный PDF отдаём, только если напечатанный в нём статус оплаты совпадает с текущим.
  const useFile = invoice.file !== null && invoice.fileMatchesStatus === payment.status
  return {
    available: true, reason: null,
    fileName: `${invoice.number}.pdf`,
    number: invoice.number, note: invoice.note,
    includedCount: rows.length, totalCount: totals.totalCount,
    source: useFile ? { type: 'file', url: `${import.meta.env.BASE_URL}${invoice.file}` } : { type: 'generated' },
  }
}

export function buildNextAction(requestStatus: OrderView['requestStatus'], payment: PaymentView, totals: OrderTotals, invoice: InvoiceAvailability): NextAction {
  const money = (v: number) => formatMoney(v, payment.currency)
  if (payment.status === 'refunded') {
    return { tone: 'info', title: 'Возврат оформлен', text: 'Платёж возвращён. Если нужна новая поставка, свяжитесь с менеджером.' }
  }
  if (payment.status === 'partial') {
    return { tone: 'attention', title: 'Доплатите остаток по счёту', text: `Остаток к оплате: ${money(payment.balance ?? 0)}.` }
  }
  switch (requestStatus) {
    case 'sourcing':
      return { tone: 'info', title: 'Действий не требуется', text: 'Мы ищем товары у поставщиков. Сообщим, когда подбор будет готов.' }
    case 'selecting':
      return payment.status === 'awaiting'
        ? {
            tone: 'attention',
            title: 'Можно оплатить счёт на подобранные позиции',
            text: `Счёт ${invoice.number} выставлен на ${invoice.includedCount} из ${invoice.totalCount} позиций (${money(payment.amountDue ?? 0)}). Позиция, ожидающая подбора, в него не входит — итог по заявке может измениться.`,
          }
        : { tone: 'info', title: 'Действий не требуется', text: `Подобрано ${totals.selectedCount} из ${totals.totalCount}. Итоговая сумма станет известна после подбора оставшихся позиций.` }
    case 'invoice_issued':
      return payment.status === 'awaiting'
        ? { tone: 'attention', title: 'Оплатите счёт', text: `Скачайте счёт ${invoice.number} и оплатите ${money(payment.amountDue ?? 0)}.` }
        : { tone: 'info', title: 'Ожидайте счёт', text: 'Счёт пока не выставлен — мы сообщим, когда он будет готов.' }
    case 'in_progress':
      return { tone: 'success', title: 'Оплата получена, заказ выполняется', text: `Самый долгий срок отгрузки: ${totals.longestEta ?? 'уточняется'}.` }
    case 'completed':
      return { tone: 'success', title: 'Заказ завершён', text: 'Все товары доставлены. Счёт доступен для скачивания в любое время.' }
  }
}

/** Собирает полную модель страницы для сценария. paymentOverride — независимая смена статуса оплаты (демо). */
export function buildOrderView(scenarioId: string, paymentOverride: PaymentStatus | null = null, requestId = DEFAULT_REQUEST_ID): OrderView {
  const scenario = must(scenarios.find((s) => s.id === scenarioId), `сценарий ${scenarioId}`)
  const request = must(requests.find((r) => r.id === requestId), `запрос ${requestId}`)
  const customer = must(customers.find((c) => c.id === request.customerId), `клиент ${request.customerId}`)
  const payer = must(payers.find((p) => p.id === request.payerId), `плательщик ${request.payerId}`)
  const basePayment = must(payments.find((p) => p.id === scenario.paymentId), `платёж ${scenario.paymentId}`)
  const invoice = scenario.invoiceId ? must(invoices.find((i) => i.id === scenario.invoiceId), `счёт ${scenario.invoiceId}`) : null

  const products = buildProducts(request.id, scenario)
  const totals = computeTotals(products, request.currency)
  const rows = invoice ? invoiceRows(invoice, products) : []
  const payment = buildPayment(basePayment, invoice, rows, paymentOverride, request.currency)
  const invoiceView = buildInvoiceAvailability(payment, invoice, rows, totals)
  const includedIds = new Set(invoice?.productIds ?? [])

  return {
    scenario, request, customer, payer, company,
    requestStatus: scenario.requestStatus,
    timeline: buildTimeline(scenario),
    products,
    excludedFromInvoice: invoice ? products.filter((p) => !includedIds.has(p.id)) : [],
    totals, payment, invoice: invoiceView,
    paymentEditable: invoice !== null,
    nextAction: buildNextAction(scenario.requestStatus, payment, totals, invoiceView),
  }
}

/** Документ для PDF строится из той же модели, что и интерфейс. Возвращает null, если счёт недоступен. */
export function buildInvoiceDocument(view: OrderView): InvoiceDocument | null {
  const { payment, invoice } = view
  if (!invoice.available || !payment.invoiceNumber || payment.amountDue === null || !invoice.fileName) return null
  const included = view.products.filter((p) => !view.excludedFromInvoice.some((e) => e.id === p.id))
  const lines = included.map((p, i) => {
    if (!p.offer) throw new Error('Счёт нельзя сформировать: в нём есть неподобранная позиция')
    return {
      index: i + 1,
      name: p.offer.supplierProductName,
      sku: p.offer.sku,
      requestedName: p.namesDiffer ? p.originalName : null,
      quantity: p.quantity, unit: p.unit, unitPrice: p.offer.unitPrice, totalPrice: p.offer.totalPrice,
    }
  })
  return {
    company: view.company,
    invoiceNumber: payment.invoiceNumber,
    requestNumber: view.request.number,
    customer: view.customer, payer: view.payer, lines,
    excluded: view.excludedFromInvoice.map((p) => ({ index: p.index, name: p.originalName, quantity: p.quantity, unit: p.unit })),
    note: invoice.note ?? '',
    currency: view.totals.currency,
    totalAmount: payment.amountDue,
    paymentStatus: payment.status,
    paidAmount: payment.paidAmount,
    balance: payment.balance ?? 0,
    fileName: invoice.fileName,
  }
}
