import { useState } from 'react'
import { AlertCircle, Download, FileText, Loader2 } from 'lucide-react'
import type { InvoiceDocument, OrderView } from '../types'
import { buildInvoiceDocument } from '../domain/order'
import { downloadInvoicePdf } from '../services/downloadInvoice'
import { Button, Card } from './ui'

export function InvoiceCard({ view }: { view: OrderView }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { invoice } = view

  const download = async () => {
    setError(null)
    setBusy(true)
    try {
      const doc: InvoiceDocument | null = buildInvoiceDocument(view)
      if (!doc) throw new Error('Счёт недоступен для текущего состояния заявки.')
      await downloadInvoicePdf(doc)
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
          <p className="text-sm text-slate-600">Счёт <span className="font-semibold text-navy-900">{view.payment.invoiceNumber}</span> готов. Файл: <span className="font-mono text-xs">{invoice.fileName}</span></p>
        </>
      ) : (
        <p className="text-sm text-slate-600">{invoice.reason}</p>
      )}
      <Button className="mt-4 w-full" icon={busy ? Loader2 : Download} disabled={!invoice.available || busy} onClick={download} aria-busy={busy}>
        {busy ? 'Формируем PDF…' : 'Скачать счёт (PDF)'}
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
