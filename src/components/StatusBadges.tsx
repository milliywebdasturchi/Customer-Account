import type { PaymentStatus, ProductStatus, RequestStatus } from '../types'
import { PAYMENT_STATUS, PRODUCT_STATUS, REQUEST_STATUS } from '../domain/labels'
import { Badge } from './ui'

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const s = REQUEST_STATUS[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const s = PAYMENT_STATUS[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const s = PRODUCT_STATUS[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}
