import { useState } from 'react'
import { ArrowRight, PackageSearch } from 'lucide-react'
import type { OrderTotals, ProductRow } from '../types'
import { formatDate, formatMoney, formatNumber } from '../domain/format'
import { ProductStatusBadge } from './StatusBadges'
import { Card, cn } from './ui'

type Filter = 'all' | 'selected' | 'pending'

const PENDING_PRICE = (
  <span className="text-xs font-medium text-amber-700">Цена уточняется</span>
)

function OfferName({ p }: { p: ProductRow }) {
  if (!p.offer) {
    return <span className="text-sm font-medium text-amber-700">Ожидает подбора</span>
  }
  return (
    <div className="flex gap-2">
      <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" aria-hidden />
      <div>
        <p className="text-sm font-medium text-navy-900">{p.offer.supplierProductName}</p>
        <p className="text-xs text-slate-500">{p.namesDiffer ? 'Аналог от поставщика' : 'Совпадает с запросом'}</p>
      </div>
    </div>
  )
}

function DesktopTable({ rows, currency }: { rows: ProductRow[]; currency: OrderTotals['currency'] }) {
  const th = 'px-3 py-3 align-bottom text-left text-xs font-semibold uppercase tracking-wide text-slate-500'
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[1000px] border-collapse text-sm">
        <caption className="sr-only">Товары заявки</caption>
        <thead className="bg-slate-50">
          <tr>
            <th scope="col" className={th}>№</th>
            <th scope="col" className={th}>Запрошено покупателем</th>
            <th scope="col" className={th}>Предложение поставщика</th>
            <th scope="col" className={th}>Поставщик</th>
            <th scope="col" className={cn(th, 'text-right')}>Кол-во</th>
            <th scope="col" className={th}>Ед.</th>
            <th scope="col" className={cn(th, 'text-right')}>Цена за ед.</th>
            <th scope="col" className={cn(th, 'text-right')}>Сумма</th>
            <th scope="col" className={th}>Доставка</th>
            <th scope="col" className={th}>Статус</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((p) => (
            <tr key={p.id} className={cn('align-top', !p.offer && 'bg-amber-50/40')}>
              <td className="px-3 py-3 text-slate-500">{p.index}</td>
              <td className="max-w-[220px] px-3 py-3 text-slate-800">{p.originalName}</td>
              <td className="max-w-[240px] px-3 py-3"><OfferName p={p} /></td>
              <td className="px-3 py-3 text-slate-700">{p.offer?.supplierName ?? <span className="text-slate-400">—</span>}</td>
              <td className="px-3 py-3 text-right tabular-nums">{formatNumber(p.quantity)}</td>
              <td className="px-3 py-3 text-slate-600">{p.unit}</td>
              <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{p.offer ? formatMoney(p.offer.unitPrice, currency) : PENDING_PRICE}</td>
              <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-navy-900">{p.offer ? formatMoney(p.offer.totalPrice, currency) : PENDING_PRICE}</td>
              <td className="whitespace-nowrap px-3 py-3 text-slate-700">{p.offer ? formatDate(p.offer.deliveryDate) : <span className="text-slate-400">Уточняется</span>}</td>
              <td className="px-3 py-3 pr-4"><ProductStatusBadge status={p.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function MobileCards({ rows, currency }: { rows: ProductRow[]; currency: OrderTotals['currency'] }) {
  return (
    <ul className="divide-y divide-slate-100 md:hidden">
      {rows.map((p) => (
        <li key={p.id} className={cn('space-y-3 p-4', !p.offer && 'bg-amber-50/40')}>
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-semibold text-slate-400">№ {p.index}</p>
            <ProductStatusBadge status={p.status} />
          </div>
          <div>
            <p className="text-xs text-slate-500">Запрошено</p>
            <p className="text-sm text-slate-800">{p.originalName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Предложение поставщика</p>
            <OfferName p={p} />
            {p.offer && <p className="mt-1 pl-6 text-xs text-slate-500">{p.offer.supplierName}</p>}
          </div>
          <div className="flex items-end justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2">
            <div className="text-xs text-slate-500">
              {formatNumber(p.quantity)} {p.unit}
              {p.offer && <> × {formatMoney(p.offer.unitPrice, currency)}</>}
            </div>
            <div className="text-right text-base font-bold tabular-nums text-navy-900">
              {p.offer ? formatMoney(p.offer.totalPrice, currency) : PENDING_PRICE}
            </div>
          </div>
          <p className="text-xs text-slate-500">Доставка: <span className="text-slate-800">{p.offer ? formatDate(p.offer.deliveryDate) : 'уточняется'}</span></p>
        </li>
      ))}
    </ul>
  )
}

export function ProductsTable({ products, totals }: { products: ProductRow[]; totals: OrderTotals }) {
  const [filter, setFilter] = useState<Filter>('all')
  const rows = products.filter((p) => filter === 'all' || (filter === 'pending' ? !p.offer : !!p.offer))
  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: 'Все', count: totals.totalCount },
    { id: 'selected', label: 'Подобраны', count: totals.selectedCount },
    { id: 'pending', label: 'Ожидают', count: totals.pendingCount },
  ]
  return (
    <Card
      title="Товары заявки"
      icon={PackageSearch}
      action={
        <div role="group" aria-label="Фильтр товаров" className="flex rounded-lg bg-slate-100 p-0.5">
          {tabs.map((t) => (
            <button key={t.id} type="button" aria-pressed={filter === t.id} onClick={() => setFilter(t.id)}
              className={cn('min-h-9 rounded-md px-2.5 text-xs font-semibold sm:px-3', filter === t.id ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900')}>
              {t.label} <span className="text-slate-400">{t.count}</span>
            </button>
          ))}
        </div>
      }
      className="[&>div]:p-0"
    >
      {rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">
          {filter === 'pending' ? 'Все товары подобраны — ожидающих позиций нет.' : 'Товары ещё не подобраны. Мы сообщим, когда появятся предложения.'}
        </p>
      ) : (
        <>
          <DesktopTable rows={rows} currency={totals.currency} />
          <MobileCards rows={rows} currency={totals.currency} />
        </>
      )}
    </Card>
  )
}
