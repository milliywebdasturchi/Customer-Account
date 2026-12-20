import type { InvoiceDocument } from '../types'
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

/** Генерирует PDF и запускает скачивание файла с именем, равным номеру счёта. */
export async function downloadInvoicePdf(inv: InvoiceDocument): Promise<void> {
  // jsPDF (~400 КБ) подгружается только при первом скачивании.
  const [{ renderInvoicePdf }, fonts] = await Promise.all([import('./invoicePdf'), loadFonts()])
  const pdf = renderInvoicePdf(inv, fonts)
  pdf.save(inv.fileName)
}
