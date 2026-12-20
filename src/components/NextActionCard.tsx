import { CheckCircle2, Hourglass, TriangleAlert } from 'lucide-react'
import type { NextAction } from '../types'
import { cn } from './ui'

const STYLE = {
  info: { box: 'border-navy-200 bg-navy-50', icon: 'text-navy-600', Icon: Hourglass },
  success: { box: 'border-emerald-200 bg-emerald-50', icon: 'text-emerald-600', Icon: CheckCircle2 },
  attention: { box: 'border-amber-300 bg-amber-50', icon: 'text-amber-600', Icon: TriangleAlert },
} as const

export function NextActionCard({ action }: { action: NextAction }) {
  const s = STYLE[action.tone]
  return (
    <div role="status" className={cn('flex gap-3 rounded-2xl border p-4 sm:p-5', s.box)}>
      <s.Icon className={cn('mt-0.5 h-5 w-5 shrink-0', s.icon)} aria-hidden />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Что делать сейчас</p>
        <p className="mt-0.5 font-semibold text-navy-900">{action.title}</p>
        <p className="mt-0.5 text-sm text-slate-700">{action.text}</p>
      </div>
    </div>
  )
}
