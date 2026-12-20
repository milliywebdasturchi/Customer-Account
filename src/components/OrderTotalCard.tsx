import { Truck } from 'lucide-react'
import type { OrderTotals } from '../types'
import { formatDate, formatMoney } from '../domain/format'
import { Badge, Card, DefRow, cn } from './ui'

export const PRELIMINARY_NOTE = 'Общая стоимость предварительная. Итоговая сумма может измениться после подбора оставшегося товара.'

export function OrderTotalCard({ totals }: { totals: OrderTotals }) {
  const money = (v: number) => formatMoney(v, totals.currency)
  const pct = totals.totalCount ? (totals.selectedCount / totals.totalCount) * 100 : 0
  return (
    <Card
      title="Стоимость заказа"
      action={<Badge tone={totals.isFinal ? 'success' : 'warning'}>{totals.isFinal ? 'Итоговая' : 'Предварительная'}</Badge>}
      className={cn(totals.isFinal ? 'border-emerald-200' : 'border-dashed border-amber-300')}
    >
      <p className="text-xs text-slate-500">{totals.isFinal ? 'Итоговая стоимость' : 'Стоимость выбранных товаров'}</p>
      {totals.selectedAmount !== null ? (
        <p className={cn('mt-1 text-3xl font-bold tabular-nums', totals.isFinal ? 'text-navy-900' : 'text-amber-800')}>
          {money(totals.selectedAmount)}
        </p>
      ) : (
        <p className="mt-1 text-xl font-semibold text-amber-700">Цена уточняется</p>
      )}

      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="text-slate-500">Выбрано товаров</span>
          <span className="font-semibold text-navy-900">{totals.selectedCount} / {totals.totalCount}</span>
        </div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={totals.totalCount} aria-valuenow={totals.selectedCount} aria-label="Подобрано товаров"
          className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className={cn('h-full rounded-full', totals.isFinal ? 'bg-emerald-500' : 'bg-amber-400')} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <dl className="mt-3 divide-y divide-slate-100">
        <DefRow label="Не выбрано">{totals.pendingCount === 0 ? 'нет' : `${totals.pendingCount} шт.`}</DefRow>
        <DefRow label="Итоговая стоимость" strong>
          {totals.finalAmount !== null ? money(totals.finalAmount) : <span className="font-medium text-amber-700">Пока не определена</span>}
        </DefRow>
        <DefRow label={<span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5" aria-hidden />Доставка до</span>}>
          {totals.expectedDelivery ? formatDate(totals.expectedDelivery) : <span className="text-slate-500">Уточняется</span>}
        </DefRow>
      </dl>

      {!totals.isFinal && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
          {totals.selectedAmount !== null ? PRELIMINARY_NOTE : 'Стоимость будет известна после подбора товаров поставщиками.'}
        </p>
      )}
    </Card>
  )
}
