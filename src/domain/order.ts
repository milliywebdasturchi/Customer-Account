import companyJson from '../data/company.json'
import customersJson from '../data/customers.json'
import payersJson from '../data/payers.json'
import requestsJson from '../data/requests.json'
import productsJson from '../data/products.json'
import offersJson from '../data/offers.json'
import paymentsJson from '../data/payments.json'
import stagesJson from '../data/timeline-stages.json'
import scenariosJson from '../data/scenarios.json'
import type {
  Company, Customer, DemoScenario, InvoiceAvailability, InvoiceDocument, NextAction, OrderTotals, OrderView,
  Payer, Payment, PaymentStatus, PaymentView, ProductRow, Request, RequestedProduct, SupplierOffer,
  TimelineStageDef, TimelineStep,
} from '../types'
import { formatDate, formatMoney } from './format'

/* Данные приводятся к типам в одном месте; остальной код работает только с типами. */
const company = companyJson as Company
const customers = customersJson as Customer[]
const payers = payersJson as Payer[]
const requests = requestsJson as Request[]
const requestedProducts = productsJson as RequestedProduct[]
const offers = offersJson as SupplierOffer[]
const payments = paymentsJson as Payment[]
const stages = stagesJson as TimelineStageDef[]
export const scenarios = scenariosJson as DemoScenario[]

export const DEFAULT_REQUEST_ID = 'req-001'

function must<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Нарушена целостность данных: не найден ${what}`)
  return value
}

/** Сумма оплаты, соответствующая выбранному статусу (демо-переопределение независимо от заявки). */
export function paidAmountFor(status: PaymentStatus, total: number | null, base: number): number {
  if (total === null) return 0
  switch (status) {
    case 'confirmed': return total
    case 'partial': return Math.round(total / 2)
    case 'awaiting':
    case 'not_issued':
    case 'refunded': return 0
    default: return base
  }
}

/** Можно ли выставить счёт: все позиции подобраны и сценарий допускает счёт. */
export function canIssueInvoice(scenario: DemoScenario, selectedCount: number, totalCount: number): boolean {
  return scenario.invoiceAvailable && selectedCount === totalCount && totalCount > 0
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
            supplierName: offer.supplierName,
            supplierProductName: offer.supplierProductName,
            unitPrice: offer.unitPrice,
            totalPrice: p.quantity * offer.unitPrice,
            deliveryDate: offer.deliveryDate,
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
  const dates = selected.map((p) => p.offer!.deliveryDate).sort()
  return {
    currency,
    totalCount: products.length,
    selectedCount: selected.length,
    pendingCount,
    selectedAmount,
    isFinal,
    finalAmount: isFinal ? selectedAmount : null,
    // Дата доставки заказа определена, только когда подобраны все позиции.
    expectedDelivery: isFinal ? dates[dates.length - 1] ?? null : null,
  }
}

function buildTimeline(scenario: DemoScenario): TimelineStep[] {
  return scenario.timeline.map((entry, i) => {
    const def = must(stages.find((s) => s.id === entry.stageId), `этап ${entry.stageId}`)
    return {
      id: def.id,
      position: i + 1,
      title: def.title,
      description: entry.note ?? def.description,
      status: entry.status,
      tone: def.currentTone,
      date: entry.date,
    }
  })
}

function buildPayment(base: Payment, totals: OrderTotals, invoiceIssuable: boolean, override: PaymentStatus | null): PaymentView {
  const status = override ?? base.status
  const issued = invoiceIssuable && status !== 'not_issued'
  const amountDue = issued ? totals.finalAmount : null
  const paidAmount = override ? paidAmountFor(status, amountDue, base.paidAmount) : base.paidAmount
  return {
    status,
    invoiceNumber: issued ? base.invoiceNumber : null,
    invoiceDate: issued ? base.invoiceDate : null,
    dueDate: issued ? base.dueDate : null,
    amountDue,
    paidAmount: issued ? paidAmount : 0,
    balance: amountDue === null ? null : status === 'refunded' ? 0 : Math.max(amountDue - paidAmount, 0),
    currency: totals.currency,
  }
}

function buildInvoiceAvailability(payment: PaymentView, invoiceIssuable: boolean): InvoiceAvailability {
  if (!invoiceIssuable) {
    return { available: false, reason: 'Счёт будет сформирован, когда подобраны все товары заявки.', fileName: null }
  }
  if (payment.status === 'not_issued' || !payment.invoiceNumber) {
    return { available: false, reason: 'Счёт ещё не выставлен — статус оплаты «Не выставлен».', fileName: null }
  }
  return { available: true, reason: null, fileName: `${payment.invoiceNumber}.pdf` }
}

export function buildNextAction(requestStatus: OrderView['requestStatus'], payment: PaymentView, totals: OrderTotals): NextAction {
  if (payment.status === 'refunded') {
    return { tone: 'info', title: 'Возврат оформлен', text: 'Платёж возвращён. Если нужна новая поставка, свяжитесь с менеджером.' }
  }
  if (payment.status === 'partial') {
    return { tone: 'attention', title: 'Доплатите остаток по счёту', text: `Остаток к оплате: ${formatMoney(payment.balance ?? 0, payment.currency)}.` }
  }
  switch (requestStatus) {
    case 'sourcing':
      return { tone: 'info', title: 'Действий не требуется', text: 'Мы ищем товары у поставщиков. Сообщим, когда подбор будет готов.' }
    case 'selecting':
      return {
        tone: 'info',
        title: 'Действий не требуется',
        text: `Подобрано ${totals.selectedCount} из ${totals.totalCount}. Осталось подобрать позиций: ${totals.pendingCount}. Итоговая сумма станет известна после подбора.`,
      }
    case 'invoice_issued':
      return payment.status === 'awaiting'
        ? { tone: 'attention', title: 'Оплатите счёт', text: `Скачайте счёт и оплатите ${formatMoney(payment.amountDue ?? 0, payment.currency)} до ${formatDate(payment.dueDate)}.` }
        : { tone: 'info', title: 'Ожидайте счёт', text: 'Счёт пока не выставлен — мы сообщим, когда он будет готов.' }
    case 'in_progress':
      return { tone: 'success', title: 'Оплата получена, заказ выполняется', text: `Ожидаемая дата доставки: ${formatDate(totals.expectedDelivery)}.` }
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

  const products = buildProducts(request.id, scenario)
  const totals = computeTotals(products, request.currency)
  const issuable = canIssueInvoice(scenario, totals.selectedCount, totals.totalCount)
  // Переопределение не может выставить счёт раньше времени: пока товары не подобраны, статус остаётся «Не выставлен».
  const effectiveOverride = issuable ? paymentOverride : null
  const payment = buildPayment(basePayment, totals, issuable, effectiveOverride)

  return {
    scenario, request, customer, payer, company,
    requestStatus: scenario.requestStatus,
    timeline: buildTimeline(scenario),
    products, totals, payment,
    invoice: buildInvoiceAvailability(payment, issuable),
    nextAction: buildNextAction(scenario.requestStatus, payment, totals),
  }
}

/** Документ для PDF строится из той же модели, что и интерфейс. Возвращает null, если счёт недоступен. */
export function buildInvoiceDocument(view: OrderView): InvoiceDocument | null {
  const { payment, invoice, totals } = view
  if (!invoice.available || !payment.invoiceNumber || !payment.invoiceDate || !payment.dueDate || payment.amountDue === null || !invoice.fileName) {
    return null
  }
  const lines = view.products.map((p) => {
    if (!p.offer) throw new Error('Счёт нельзя сформировать: есть неподобранные позиции')
    return {
      index: p.index,
      name: p.offer.supplierProductName,
      requestedName: p.namesDiffer ? p.originalName : null,
      supplierName: p.offer.supplierName,
      quantity: p.quantity,
      unit: p.unit,
      unitPrice: p.offer.unitPrice,
      totalPrice: p.offer.totalPrice,
    }
  })
  return {
    company: view.company,
    invoiceNumber: payment.invoiceNumber,
    invoiceDate: payment.invoiceDate,
    dueDate: payment.dueDate,
    requestNumber: view.request.number,
    customer: view.customer,
    payer: view.payer,
    lines,
    currency: totals.currency,
    totalAmount: payment.amountDue,
    paymentStatus: payment.status,
    paidAmount: payment.paidAmount,
    balance: payment.balance ?? 0,
    fileName: invoice.fileName,
  }
}
