import type { InvoiceDocument, InvoiceSource } from '../types'
import type { PdfFonts } from './invoicePdf'

/* ---------- Загрузка шрифтов и скачивание (только браузер) ---------- */

let fontsPromise: Promise<PdfFonts> | null = null

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return btoa(binary)
}

async function fetchFont(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Не удалось загрузить шрифт ${url} (${res.status})`)
  return toBase64(await res.arrayBuffer())
}

export function loadFonts(): Promise<PdfFonts> {
  if (!fontsPromise) {
    const base = import.meta.env.BASE_URL
    fontsPromise = Promise.all([fetchFont(`${base}fonts/DejaVuSans.ttf`), fetchFont(`${base}fonts/DejaVuSans-Bold.ttf`)])
      .then(([regular, bold]) => ({ regular, bold }))
      .catch((e) => { fontsPromise = null; throw e })
  }
  return fontsPromise
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Скачивает счёт: готовый учебный PDF из материалов (если совпадает статус оплаты) либо PDF, сгенерированный jsPDF. */
export async function downloadInvoice(source: InvoiceSource, doc: InvoiceDocument): Promise<void> {
  if (source.type === 'file') {
    const res = await fetch(source.url)
    if (!res.ok) throw new Error(`Не удалось загрузить файл счёта (${res.status}).`)
    saveBlob(await res.blob(), doc.fileName)
    return
  }
  // jsPDF (~400 КБ) подгружается только при первом скачивании.
  const [{ renderInvoicePdf }, fonts] = await Promise.all([import('./invoicePdf'), loadFonts()])
  renderInvoicePdf(doc, fonts).save(doc.fileName)
}
