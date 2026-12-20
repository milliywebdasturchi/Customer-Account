import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { Tone } from '../domain/labels'

export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

const TONE_BADGE: Record<Tone, string> = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  warning: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  danger: 'bg-red-50 text-red-700 ring-red-600/20',
  info: 'bg-navy-50 text-navy-700 ring-navy-600/20',
  neutral: 'bg-slate-100 text-slate-600 ring-slate-500/20',
}
export const TONE_DOT: Record<Tone, string> = {
  success: 'bg-emerald-500', warning: 'bg-amber-500', danger: 'bg-red-500', info: 'bg-navy-500', neutral: 'bg-slate-400',
}

export function Badge({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', TONE_BADGE[tone], className)}>
      <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full', TONE_DOT[tone])} />
      {children}
    </span>
  )
}

export function Card({ title, icon: Icon, action, children, className }: {
  title?: string; icon?: LucideIcon; action?: ReactNode; children: ReactNode; className?: string
}) {
  return (
    <section className={cn('rounded-2xl border border-slate-200 bg-white shadow-card', className)}>
      {title && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            {Icon && <Icon className="h-4 w-4 text-navy-500" aria-hidden />}
            {title}
          </h2>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function DefRow({ label, children, strong }: { label: ReactNode; children: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className={cn('min-w-0 text-right', strong ? 'font-semibold text-navy-900' : 'text-slate-800')}>{children}</dd>
    </div>
  )
}

export function Button({ variant = 'primary', icon: Icon, className, children, ...rest }: {
  variant?: 'primary' | 'secondary' | 'ghost'; icon?: LucideIcon
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const styles = {
    primary: 'bg-navy-800 text-white hover:bg-navy-900 disabled:bg-slate-200 disabled:text-slate-500',
    secondary: 'border border-slate-300 bg-white text-navy-900 hover:bg-slate-50 disabled:text-slate-400',
    ghost: 'text-navy-800 hover:bg-navy-50',
  }[variant]
  return (
    <button type="button" className={cn('inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors', styles, className)} {...rest}>
      {Icon && <Icon className="h-4 w-4" aria-hidden />}
      {children}
    </button>
  )
}
