import { FlaskConical } from 'lucide-react'
import type { DemoScenario, PaymentStatus } from '../types'
import { PAYMENT_STATUS, PAYMENT_STATUS_ORDER } from '../domain/labels'
import { cn } from './ui'

export function ScenarioSwitcher({ scenarios, activeId, onSelect, paymentStatus, canChangePayment, onPaymentChange }: {
  scenarios: DemoScenario[]
  activeId: string
  onSelect: (id: string) => void
  paymentStatus: PaymentStatus
  canChangePayment: boolean
  onPaymentChange: (s: PaymentStatus) => void
}) {
  const active = scenarios.find((s) => s.id === activeId)
  return (
    <div className="border-b border-navy-900 bg-navy-950 text-white" role="region" aria-label="Панель демо-сценариев">
      <div className="mx-auto max-w-7xl space-y-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-400/15 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-amber-300">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden /> Демо-режим
          </span>
          <p className="text-xs text-navy-200">{active?.description}</p>
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div role="group" aria-label="Сценарий" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:flex lg:flex-wrap">
            {scenarios.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={s.id === activeId}
                onClick={() => onSelect(s.id)}
                className={cn(
                  'min-h-11 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:ring-offset-navy-950',
                  s.id === activeId ? 'bg-white text-navy-900' : 'bg-white/10 text-navy-100 hover:bg-white/20',
                )}
              >
                {s.shortName}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1 text-xs text-navy-200 lg:w-72">
            Статус оплаты (меняется независимо от статуса заявки)
            <select
              value={paymentStatus}
              disabled={!canChangePayment}
              onChange={(e) => onPaymentChange(e.target.value as PaymentStatus)}
              className="min-h-11 rounded-lg border border-white/20 bg-white/10 px-3 text-sm text-white disabled:opacity-50 [&>option]:text-slate-900"
            >
              {PAYMENT_STATUS_ORDER.map((st) => (
                <option key={st} value={st}>{PAYMENT_STATUS[st].label}</option>
              ))}
            </select>
            {!canChangePayment && <span className="text-[11px] text-amber-300">Доступно, когда подобраны все товары (сценарии 3–5).</span>}
          </label>
        </div>
      </div>
    </div>
  )
}
