import { CreditCard } from 'lucide-react'
import type { PaymentView } from '../types'
import { PAYMENT_STATUS } from '../domain/labels'
import { formatMoney } from '../domain/format'
import { PaymentStatusBadge } from './StatusBadges'
import { Card, DefRow } from './ui'

export function PaymentStatusCard({ payment }: { payment: PaymentView }) {
  const issued = payment.invoiceNumber !== null
  const money = (v: number) => formatMoney(v, payment.currency)
  return (
    <Card title="Оплата" icon={CreditCard} action={<PaymentStatusBadge status={payment.status} />}>
      <p className="text-sm text-slate-600">{PAYMENT_STATUS[payment.status].hint}</p>
      <dl className="mt-3 divide-y divide-slate-100">
        <DefRow label="Номер счёта">{payment.invoiceNumber ?? '—'}</DefRow>
        <DefRow label="К оплате по счёту" strong>
          {payment.amountDue !== null ? money(payment.amountDue) : <span className="font-medium text-amber-700">Счёт не выставлен</span>}
        </DefRow>
        <DefRow label="Оплачено">{issued ? money(payment.paidAmount) : '—'}</DefRow>
        {payment.status === 'refunded' ? (
          <DefRow label="Возвращено">{payment.amountDue !== null ? money(payment.amountDue) : '—'}</DefRow>
        ) : (
          <DefRow label="Остаток">{payment.balance !== null && issued ? money(payment.balance) : '—'}</DefRow>
        )}
      </dl>
    </Card>
  )
}
