/** Доменные типы. Все сущности связаны между собой по id (см. src/data). */

export type Currency = 'INR'

/** Статус заявки (этап обработки). НЕ зависит от статуса оплаты. */
export type RequestStatus = 'sourcing' | 'selecting' | 'invoice_issued' | 'in_progress' | 'completed'

/** Статус оплаты. НЕ зависит от статуса заявки. */
export type PaymentStatus = 'not_issued' | 'awaiting' | 'confirmed' | 'partial' | 'refunded'

export type ProductStatus = 'pending' | 'matched' | 'confirmed' | 'unavailable'

export type TimelineStatus = 'done' | 'current' | 'upcoming'

export interface Customer {
  id: string
  name: string
  company: string
  email: string
  phone: string
  address: string
}

export interface Payer {
  id: string
  name: string
  taxId: string
  address: string
}

export interface Request {
  id: string
  number: string
  createdAt: string
  customerId: string
  payerId: string
  currency: Currency
}

/** Позиция, запрошенная покупателем. Цена и поставщик здесь НЕ хранятся. */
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
  supplierName: string
  supplierProductName: string
  unitPrice: number
  deliveryDate: string
}

export interface Payment {
  id: string
  status: PaymentStatus
  invoiceNumber: string | null
  invoiceDate: string | null
  dueDate: string | null
  /** Сумма, оплаченная покупателем (целые рупии). */
  paidAmount: number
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
  selectedProducts: string[]
  /** Статус выбранных позиций: подобран поставщиком или подтверждён. */
  offerStage: 'matched' | 'confirmed'
  invoiceAvailable: boolean
  timeline: TimelineEntry[]
}

export interface Company {
  name: string
  tagline: string
  email: string
  phone: string
  workingHours: string
  manager: string
  address: string
  bank: { name: string; accountName: string; account: string; ifsc: string; upi: string }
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
    supplierName: string
    supplierProductName: string
    unitPrice: number
    totalPrice: number
    deliveryDate: string
  } | null
  /** Название у поставщика отличается от запрошенного. */
  namesDiffer: boolean
}

export interface OrderTotals {
  currency: Currency
  totalCount: number
  selectedCount: number
  pendingCount: number
  /** Сумма выбранных позиций; null, если выбрано 0 позиций. */
  selectedAmount: number | null
  isFinal: boolean
  finalAmount: number | null
  expectedDelivery: string | null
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
  invoiceDate: string | null
  dueDate: string | null
  /** К оплате; null, пока итоговая сумма не определена. */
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

export interface InvoiceAvailability {
  available: boolean
  /** Причина недоступности (для пользователя). */
  reason: string | null
  fileName: string | null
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
  totals: OrderTotals
  payment: PaymentView
  invoice: InvoiceAvailability
  nextAction: NextAction
}

export interface InvoiceLine {
  index: number
  name: string
  requestedName: string | null
  supplierName: string
  quantity: number
  unit: string
  unitPrice: number
  totalPrice: number
}

/** Данные, из которых строится PDF. Собираются из OrderView — тот же источник, что и интерфейс. */
export interface InvoiceDocument {
  company: Company
  invoiceNumber: string
  invoiceDate: string
  dueDate: string
  requestNumber: string
  customer: Customer
  payer: Payer
  lines: InvoiceLine[]
  currency: Currency
  totalAmount: number
  paymentStatus: PaymentStatus
  paidAmount: number
  balance: number
  fileName: string
}
