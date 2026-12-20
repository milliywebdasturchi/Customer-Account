/** Доменные типы. Все сущности связаны между собой по id (см. src/data). Деньги — в копейках (целые числа). */

export type Currency = 'RUB'

/** Статус заявки (этап обработки). НЕ зависит от статуса оплаты. */
export type RequestStatus = 'sourcing' | 'selecting' | 'invoice_issued' | 'in_progress' | 'completed'

/** Статус оплаты. НЕ зависит от статуса заявки. */
export type PaymentStatus = 'not_issued' | 'awaiting' | 'confirmed' | 'partial' | 'refunded'

export type ProductStatus = 'pending' | 'matched' | 'confirmed' | 'unavailable'

export type TimelineStatus = 'done' | 'current' | 'upcoming'

export interface Customer {
  id: string
  company: string
  email: string
  address: string
}

export interface Payer {
  id: string
  name: string
  inn: string
  kpp: string
  address: string
  email: string
}

export interface Request {
  id: string
  number: string
  /** В учебных данных даты нет — не выдумываем. */
  createdAt: string | null
  customerId: string
  payerId: string
  currency: Currency
}

/** Позиция, запрошенная покупателем. Цена и артикул здесь НЕ хранятся. */
export interface RequestedProduct {
  id: string
  requestId: string
  originalName: string
  quantity: number
  unit: string
}

/** Предложение поставщика по запрошенной позиции (productId -> RequestedProduct.id). */
export interface SupplierOffer {
  productId: string
  supplierProductName: string
  sku: string
  /** Цена за единицу, копейки. */
  unitPrice: number
  shippingEta: string
  /** Верхняя граница срока в рабочих днях — для определения самой долгой отгрузки. */
  etaDays: number
  /** true — данные придуманы для демонстрации (в материалах задания их нет). */
  modelled: boolean
}

export interface Payment {
  id: string
  status: PaymentStatus
  /** Оплачено, копейки. */
  paidAmount: number
}

export interface InvoiceRecord {
  id: string
  number: string
  /** Путь к готовому учебному PDF (относительно корня сайта) либо null — тогда PDF генерируется. */
  file: string | null
  /** Статус оплаты, который напечатан в готовом PDF (файл можно отдавать только при совпадении). */
  fileMatchesStatus: PaymentStatus | null
  productIds: string[]
  note: string
}

export interface TimelineStageDef {
  id: string
  title: string
  description: string
  /** Тон текущего этапа: info — работа идёт, attention — ждём действий покупателя. */
  currentTone: 'info' | 'attention'
}

export interface TimelineEntry {
  stageId: string
  status: TimelineStatus
  date: string | null
  note?: string
}

export interface DemoScenario {
  id: string
  name: string
  shortName: string
  description: string
  requestStatus: RequestStatus
  paymentId: string
  invoiceId: string | null
  selectedProducts: string[]
  /** Статус выбранных позиций: подобрана поставщиком или подтверждена. */
  offerStage: 'matched' | 'confirmed'
  timeline: TimelineEntry[]
}

export interface Company {
  name: string
  tagline: string
  email: string
}

/* ---------- Модели представления (результат доменной логики) ---------- */

export interface ProductRow {
  id: string
  index: number
  originalName: string
  quantity: number
  unit: string
  status: ProductStatus
  offer: {
    supplierProductName: string
    sku: string
    unitPrice: number
    totalPrice: number
    shippingEta: string
    modelled: boolean
  } | null
  /** Название у поставщика отличается от запрошенного. */
  namesDiffer: boolean
}

export interface OrderTotals {
  currency: Currency
  totalCount: number
  selectedCount: number
  pendingCount: number
  /** Сумма подобранных позиций; null, если подобрано 0 позиций. */
  selectedAmount: number | null
  isFinal: boolean
  finalAmount: number | null
  /** Самый долгий срок отгрузки среди подобранных позиций. */
  longestEta: string | null
}

export interface TimelineStep {
  id: string
  position: number
  title: string
  description: string
  status: TimelineStatus
  tone: 'info' | 'attention'
  date: string | null
}

export interface PaymentView {
  status: PaymentStatus
  invoiceNumber: string | null
  /** К оплате по счёту; null, если счёта нет. */
  amountDue: number | null
  paidAmount: number
  balance: number | null
  currency: Currency
}

export interface NextAction {
  tone: 'info' | 'success' | 'attention'
  title: string
  text: string
}

export type InvoiceSource = { type: 'file'; url: string } | { type: 'generated' }

export interface InvoiceAvailability {
  available: boolean
  /** Причина недоступности (для пользователя). */
  reason: string | null
  fileName: string | null
  number: string | null
  note: string | null
  includedCount: number
  totalCount: number
  source: InvoiceSource | null
}

export interface OrderView {
  scenario: DemoScenario
  request: Request
  customer: Customer
  payer: Payer
  company: Company
  requestStatus: RequestStatus
  timeline: TimelineStep[]
  products: ProductRow[]
  /** Позиции, не вошедшие в счёт (если счёт выставлен не на все позиции). */
  excludedFromInvoice: ProductRow[]
  totals: OrderTotals
  payment: PaymentView
  invoice: InvoiceAvailability
  /** В сценарии счёт выставлен — тогда имеет смысл менять статус оплаты. */
  paymentEditable: boolean
  nextAction: NextAction
}

export interface InvoiceLine {
  index: number
  name: string
  sku: string
  requestedName: string | null
  quantity: number
  unit: string
  unitPrice: number
  totalPrice: number
}

/** Данные, из которых строится PDF. Собираются из OrderView — тот же источник, что и интерфейс. */
export interface InvoiceDocument {
  company: Company
  invoiceNumber: string
  requestNumber: string
  customer: Customer
  payer: Payer
  lines: InvoiceLine[]
  /** Позиции заявки, не включённые в счёт. */
  excluded: { index: number; name: string; quantity: number; unit: string }[]
  note: string
  currency: Currency
  totalAmount: number
  paymentStatus: PaymentStatus
  paidAmount: number
  balance: number
  fileName: string
}
