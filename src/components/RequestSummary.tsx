import { ClipboardList } from 'lucide-react'
import type { OrderView } from '../types'
import { formatDate } from '../domain/format'
import { PaymentStatusBadge, RequestStatusBadge } from './StatusBadges'
import { Card } from './ui'

export function RequestSummary({ view }: { view: OrderView }) {
  const current = view.timeline.find((s) => s.status === 'current') ?? view.timeline[view.timeline.length - 1]
  const doneCount = view.timeline.filter((s) => s.status === 'done').length
  return (
    <Card title="Заявка" icon={ClipboardList}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">Номер заявки</p>
          <p className="text-xl font-bold text-navy-900">№{view.request.number}</p>
          {view.request.createdAt && <p className="mt-0.5 text-sm text-slate-500">Создана {formatDate(view.request.createdAt)}</p>}
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <div className="flex items-center gap-2 text-xs text-slate-500">Заявка <RequestStatusBadge status={view.requestStatus} /></div>
          <div className="flex items-center gap-2 text-xs text-slate-500">Оплата <PaymentStatusBadge status={view.payment.status} /></div>
        </div>
      </div>
      <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
        <span className="text-slate-500">Этап {current.position} из {view.timeline.length}: </span>
        <span className="font-medium text-navy-900">{current.title}</span>
        <span className="text-slate-500"> · завершено этапов: {doneCount}</span>
      </p>
    </Card>
  )
}
