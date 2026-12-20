import { CircleHelp, Layers3 } from 'lucide-react'
import type { Company, Customer } from '../types'
import { Button } from './ui'

export function Logo({ light }: { light?: boolean }) {
  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${light ? 'bg-white text-navy-800' : 'bg-navy-800 text-white'}`} aria-hidden>
      <Layers3 className="h-5 w-5" />
    </span>
  )
}

export function AppHeader({ company, customer, requestNumber, onHelp }: {
  company: Company; customer: Customer; requestNumber: string; onHelp: () => void
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Logo />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-bold text-navy-900">{company.name}</p>
          <p className="truncate text-xs text-slate-500">Кабинет покупателя</p>
        </div>
        <div className="mx-auto hidden rounded-lg bg-slate-100 px-3 py-1.5 text-xs md:block">
          <span className="text-slate-500">Заявка </span>
          <span className="font-semibold text-navy-900">{requestNumber}</span>
        </div>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 lg:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-100 text-xs font-bold text-navy-800" aria-hidden>
              {customer.company.charAt(0)}
            </span>
            <div className="leading-tight">
              <p className="max-w-48 truncate text-sm font-medium text-slate-800">{customer.company}</p>
              <p className="text-xs text-slate-500">{customer.name}</p>
            </div>
          </div>
          <Button variant="secondary" icon={CircleHelp} onClick={onHelp} aria-haspopup="dialog">
            <span className="hidden sm:inline">Помощь</span>
            <span className="sr-only sm:hidden">Помощь</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
