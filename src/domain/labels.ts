import type { PaymentStatus, ProductStatus, RequestStatus } from '../types'

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

export const REQUEST_STATUS: Record<RequestStatus, { label: string; tone: Tone }> = {
  sourcing: { label: 'Поиск товаров', tone: 'info' },
  selecting: { label: 'Подбор товаров', tone: 'warning' },
  invoice_issued: { label: 'Счёт выставлен', tone: 'warning' },
  in_progress: { label: 'Выполняется', tone: 'info' },
  completed: { label: 'Завершён', tone: 'success' },
}

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; hint: string; tone: Tone }> = {
  not_issued: { label: 'Не выставлен', hint: 'Счёт ещё не выставлен', tone: 'neutral' },
  awaiting: { label: 'Ожидает оплаты', hint: 'Счёт выставлен, платёж не получен', tone: 'warning' },
  confirmed: { label: 'Оплата подтверждена', hint: 'Платёж получен и подтверждён', tone: 'success' },
  partial: { label: 'Частично оплачен', hint: 'Получена часть суммы счёта', tone: 'warning' },
  refunded: { label: 'Возврат оформлен', hint: 'Платёж возвращён покупателю', tone: 'danger' },
}

export const PRODUCT_STATUS: Record<ProductStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Ожидает подбора', tone: 'warning' },
  matched: { label: 'Подобран', tone: 'info' },
  confirmed: { label: 'Подтверждён', tone: 'success' },
  unavailable: { label: 'Недоступен', tone: 'danger' },
}

export const PAYMENT_STATUS_ORDER: PaymentStatus[] = ['not_issued', 'awaiting', 'partial', 'confirmed', 'refunded']
