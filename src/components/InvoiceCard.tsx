import { useState } from 'react'
import { AlertCircle, Download, FileText, Info, Loader2 } from 'lucide-react'
import { buildInvoiceDocument } from '../domain/order'
import { downloadInvoice } from '../services/downloadInvoice'
import type { OrderView } from '../types'
import { Button, Card } from './ui'

export function InvoiceCard({ view }: { view: OrderView }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { invoice } = view

  const download = async () => {
    setError(null)
    setBusy(true)
    try {
      const doc = buildInvoiceDocument(view)
      if (!doc || !invoice.source) throw new Error('Счёт недоступен для текущего состояния заявки.')
      await downloadInvoice(invoice.source, doc)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сформировать PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Счёт на оплату" icon={FileText}>
      {invoice.available ? (
        <>
          <p className="text-sm text-slate-600">
            Счёт <span className="font-semibold text-navy-900">{invoice.number}</span> · позиций в счёте: {invoice.includedCount} из {invoice.totalCount}
          </p>
          {invoice.note && (
            <p className="mt-2 flex gap-2 rounded-lg bg-navy-50 px-3 py-2 text-xs text-navy-800">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              {invoice.note}
            </p>
          )}
          <p className="mt-2 text-xs text-slate-500">Файл: <span className="font-mono">{invoice.fileName}</span></p>
        </>
      ) : (
        <p className="text-sm text-slate-600">{invoice.reason}</p>
      )}
      <Button className="mt-4 w-full" icon={busy ? Loader2 : Download} disabled={!invoice.available || busy} onClick={download} aria-busy={busy}>
        {busy ? 'Готовим PDF…' : 'Скачать счёт (PDF)'}
      </Button>
      {error && (
        <p role="alert" className="mt-3 flex gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{error} Попробуйте ещё раз.</span>
        </p>
      )}
    </Card>
  )
}
