import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildInvoiceDocument, buildOrderView } from './order'
import { renderInvoicePdf } from '../services/invoicePdf'

const b64 = (f: string) => readFileSync(`public/fonts/${f}`).toString('base64')

describe('PDF счёта', () => {
  it('генерируется валидный PDF из данных интерфейса', () => {
    const doc = buildInvoiceDocument(buildOrderView('scenario-3'))!
    const pdf = renderInvoicePdf(doc, { regular: b64('DejaVuSans.ttf'), bold: b64('DejaVuSans-Bold.ttf') })
    const bytes = Buffer.from(pdf.output('arraybuffer'))
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-')
    expect(bytes.length).toBeGreaterThan(10_000)
    if (process.env.PDF_OUT) { mkdirSync(process.env.PDF_OUT, { recursive: true }); writeFileSync(`${process.env.PDF_OUT}/${doc.fileName}`, bytes) }
  })
})
