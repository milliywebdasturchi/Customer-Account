import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildInvoiceDocument, buildOrderView } from './order'
import { renderInvoicePdf } from '../services/invoicePdf'

const b64 = (f: string) => readFileSync(`public/fonts/${f}`).toString('base64')
const fonts = () => ({ regular: b64('DejaVuSans.ttf'), bold: b64('DejaVuSans-Bold.ttf') })

describe('PDF счёта (jsPDF)', () => {
  it.each([
    ['scenario-2', 'confirmed' as const, 'DEMO-853933'],
    ['scenario-3', null, 'DEMO-853933-2'],
  ])('%s: генерируется валидный PDF из данных интерфейса', (sc, override, number) => {
    const doc = buildInvoiceDocument(buildOrderView(sc, override))!
    expect(doc.invoiceNumber).toBe(number)
    const bytes = Buffer.from(renderInvoicePdf(doc, fonts()).output('arraybuffer'))
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-')
    expect(bytes.length).toBeGreaterThan(10_000)
    if (process.env.PDF_OUT) {
      mkdirSync(process.env.PDF_OUT, { recursive: true })
      writeFileSync(`${process.env.PDF_OUT}/gen-${sc}.pdf`, bytes)
    }
  })
})
