import { useEffect, useRef, useState } from 'react'
import { Check, Clock, Copy, Mail, Phone, X } from 'lucide-react'
import type { Company } from '../types'
import { Button } from './ui'

export function HelpDialog({ company, requestNumber, onClose }: { company: Company; requestNumber: string; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus()
    }
  }, [onClose])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(requestNumber)
      setCopied('ok')
    } catch {
      setCopied('fail')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="help-title" className="w-full max-w-md rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="help-title" className="text-lg font-semibold text-navy-900">Связаться с менеджером</h2>
            <p className="mt-1 text-sm text-slate-500">Назовите номер заявки {requestNumber} — так мы ответим быстрее.</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Закрыть" className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-4 text-sm font-medium text-slate-800">{company.manager}</p>
        <ul className="mt-2 space-y-1 text-sm">
          <li><a className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-navy-800 hover:bg-navy-50" href={`mailto:${company.email}?subject=${encodeURIComponent(`Заявка ${requestNumber}`)}`}><Mail className="h-4 w-4" aria-hidden />{company.email}</a></li>
          <li><a className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-navy-800 hover:bg-navy-50" href={`tel:${company.phone.replace(/\s/g, '')}`}><Phone className="h-4 w-4" aria-hidden />{company.phone}</a></li>
          <li className="flex min-h-11 items-center gap-3 px-2 text-slate-600"><Clock className="h-4 w-4" aria-hidden />{company.workingHours}</li>
        </ul>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button variant="secondary" icon={copied === 'ok' ? Check : Copy} onClick={copy}>
            {copied === 'ok' ? 'Номер скопирован' : 'Скопировать номер заявки'}
          </Button>
          {copied === 'fail' && <span role="status" className="text-xs text-red-600">Не удалось скопировать — выделите номер вручную.</span>}
        </div>
      </div>
    </div>
  )
}
