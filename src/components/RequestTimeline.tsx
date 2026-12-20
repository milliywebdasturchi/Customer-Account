import { Check, Clock3 } from 'lucide-react'
import type { TimelineStep } from '../types'
import { formatDate } from '../domain/format'
import { Card, cn } from './ui'

function Marker({ step }: { step: TimelineStep }) {
  if (step.status === 'done') {
    return <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="h-4 w-4" aria-hidden /></span>
  }
  if (step.status === 'current') {
    const attention = step.tone === 'attention'
    return (
      <span className={cn('flex h-7 w-7 items-center justify-center rounded-full text-white ring-4', attention ? 'bg-amber-500 ring-amber-100' : 'bg-navy-700 ring-navy-100')}>
        <Clock3 className="h-4 w-4" aria-hidden />
      </span>
    )
  }
  return <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-200 bg-white text-xs font-medium text-slate-400">{step.position}</span>
}

const STATUS_TEXT = { done: 'Выполнен', current: 'Текущий этап', upcoming: 'Впереди' } as const

export function RequestTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <Card title="Ход обработки заявки">
      <ol className="space-y-0">
        {steps.map((step, i) => {
          const last = i === steps.length - 1
          const attention = step.tone === 'attention'
          return (
            <li key={step.id} aria-current={step.status === 'current' ? 'step' : undefined} className="relative flex gap-3 pb-1">
              {!last && <span aria-hidden className={cn('absolute left-3.5 top-7 -ml-px h-[calc(100%-1.75rem)] w-0.5', step.status === 'done' ? 'bg-emerald-300' : 'bg-slate-200')} />}
              <div className="relative z-10 shrink-0 pt-0.5"><Marker step={step} /></div>
              <div className={cn('mb-2 min-w-0 flex-1 rounded-xl px-3 py-2', step.status === 'current' && (attention ? 'bg-amber-50' : 'bg-navy-50'))}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p className={cn('text-sm font-semibold', step.status === 'upcoming' ? 'text-slate-400' : 'text-navy-900')}>
                    {step.title}
                    <span className="sr-only"> — {STATUS_TEXT[step.status]}</span>
                  </p>
                  {step.date && <time className="text-xs text-slate-500" dateTime={step.date}>{formatDate(step.date)}</time>}
                </div>
                <p className={cn('text-xs', step.status === 'upcoming' ? 'text-slate-400' : 'text-slate-600')}>{step.description}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
