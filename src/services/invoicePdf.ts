import { jsPDF } from 'jspdf'
import type { InvoiceDocument } from '../types'
import { formatNumber } from '../domain/format'
import { PAYMENT_STATUS } from '../domain/labels'

/** Base64-содержимое TTF-шрифтов с кириллицей и знаком ₽ (DejaVu Sans). */
export interface PdfFonts {
  regular: string
  bold: string
}

const FONT = 'DejaVuSans'
type RGB = [number, number, number]
const NAVY: RGB = [23, 48, 90]
const INK: RGB = [30, 41, 59]
const MUTED: RGB = [100, 116, 139]

const PAGE_W = 210
const PAGE_H = 297
const M = 16
const CONTENT_W = PAGE_W - M * 2
const FOOTER_Y = PAGE_H - 9
const BOTTOM_LIMIT = PAGE_H - 24

// Колонки таблицы (мм) — как в образце materials/invoice-demo.pdf: №, товар, кол-во, цена, сумма.
const COLS = { n: M + 3, name: M + 15, qty: M + 108, price: M + 130, sum: M + 154 }

/** «2 038,00» — формат образца (рубли и копейки всегда). */
const rub = (kopecks: number) => {
  const abs = Math.abs(Math.round(kopecks))
  return `${kopecks < 0 ? '−' : ''}${formatNumber(Math.floor(abs / 100)).replace(/\u00A0/g, ' ')},${String(abs % 100).padStart(2, '0')}`
}

/**
 * Макет повторяет образец из материалов задания (invoice-demo.pdf), чтобы все счета выглядели одинаково:
 * заголовок «УЧЕБНЫЙ СЧЁТ», предупреждение, реквизиты текстом, таблица, итог и примечания.
 */
export function renderInvoicePdf(inv: InvoiceDocument, fonts: PdfFonts): jsPDF {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  pdf.addFileToVFS('DejaVuSans.ttf', fonts.regular)
  pdf.addFont('DejaVuSans.ttf', FONT, 'normal')
  pdf.addFileToVFS('DejaVuSans-Bold.ttf', fonts.bold)
  pdf.addFont('DejaVuSans-Bold.ttf', FONT, 'bold')
  pdf.setProperties({ title: `Учебный счёт ${inv.invoiceNumber}`, subject: `Заявка №${inv.requestNumber}`, author: inv.company.name })

  const font = (size: number, bold = false, color: RGB = INK) => {
    pdf.setFont(FONT, bold ? 'bold' : 'normal')
    pdf.setFontSize(size)
    pdf.setTextColor(...color)
  }
  const wrap = (text: string, width: number) => pdf.splitTextToSize(text, width) as string[]

  /* ---------- Заголовок ---------- */
  let y = 25
  font(24, true, NAVY)
  pdf.text('УЧЕБНЫЙ СЧЁТ', M, y)
  y += 8
  font(8.5, true)
  pdf.text(`${inv.invoiceNumber} / Заявка №${inv.requestNumber}`, M, y)
  y += 8

  /* ---------- Предупреждение ---------- */
  pdf.setFillColor(255, 243, 214)
  pdf.setDrawColor(245, 213, 140)
  pdf.setLineWidth(0.3)
  pdf.rect(M - 1, y, CONTENT_W + 2, 11.5, 'FD')
  font(9, true, [120, 74, 6])
  pdf.text('ВЫМЫШЛЕННЫЕ ДАННЫЕ. НЕ ДЛЯ РЕАЛЬНЫХ ПЛАТЕЖЕЙ.', M + 3, y + 7)
  y += 19

  /* ---------- Реквизиты (простым текстом, как в образце) ---------- */
  font(9)
  const requisites = [
    `Поставщик: ${inv.company.name} (вымышленная организация).`,
    `Плательщик: ${inv.payer.name}`,
    `Тестовые ИНН ${inv.payer.inn} / КПП ${inv.payer.kpp}`,
    `${inv.payer.address} / ${inv.payer.email}`,
    'Банковские реквизиты не указаны: документ учебный.',
  ]
  for (const line of requisites.flatMap((r) => wrap(r, CONTENT_W))) {
    pdf.text(line, M, y)
    y += 5
  }
  y += 6

  /* ---------- Таблица товаров ---------- */
  const tableHeader = () => {
    pdf.setFillColor(228, 234, 244)
    pdf.rect(M - 1, y, CONTENT_W + 2, 10, 'F')
    font(8.5, true, NAVY)
    pdf.text('№', COLS.n, y + 6.4)
    pdf.text('Товар поставщика', COLS.name, y + 6.4)
    pdf.text('Кол-во', COLS.qty, y + 6.4)
    pdf.text('Цена, руб.', COLS.price, y + 6.4)
    pdf.text('Сумма, руб.', COLS.sum, y + 6.4)
    y += 10
  }
  tableHeader()

  for (const line of inv.lines) {
    font(8.5)
    const nameLines = wrap(line.name, COLS.qty - COLS.name - 4)
    const rowH = Math.max(nameLines.length * 4.2 + 5.5, 10)
    if (y + rowH > BOTTOM_LIMIT) {
      pdf.addPage()
      y = 20
      tableHeader()
    }
    font(8.5)
    pdf.text(String(line.index), COLS.n, y + 6)
    pdf.text(nameLines, COLS.name, y + 6)
    pdf.text(`${line.quantity} ${line.unit}`, COLS.qty, y + 6)
    pdf.text(rub(line.unitPrice), COLS.price, y + 6)
    pdf.text(rub(line.totalPrice), COLS.sum, y + 6)
    y += rowH
    pdf.setDrawColor(226, 232, 240)
    pdf.setLineWidth(0.2)
    pdf.line(M - 1, y, M + CONTENT_W + 1, y)
  }

  /* ---------- Итог и примечания ---------- */
  const status = PAYMENT_STATUS[inv.paymentStatus]
  const notes = [
    'Учебная сумма; отдельное начисление НДС не предусмотрено.',
    ...(inv.note ? [inv.note] : []),
    ...inv.excluded.map((e) => `Позиция ${e.index}: ${e.name}, ${e.quantity} ${e.unit} - ожидает подбора, в счёт и итог не включена.`),
    inv.excluded.length > 0
      ? `В счёт включены только ${inv.lines.length} подобранных позиций.`
      : `В счёт включены все ${inv.lines.length} позиций.`,
    inv.paymentStatus === 'not_issued' ? '' : `Статус оплаты: ${status.label.toLowerCase()}.` +
      (inv.paidAmount > 0 ? ` Оплачено: ${rub(inv.paidAmount)} руб.; остаток к оплате: ${rub(inv.balance)} руб.` : ''),
  ].filter(Boolean)
  font(8.5)
  const noteLines = notes.map((n) => wrap(n, CONTENT_W))
  const blockH = 22 + noteLines.reduce((h, l) => h + l.length * 4.4 + 3, 0)
  if (y + blockH > FOOTER_Y - 8) {
    pdf.addPage()
    y = 20
  }
  y += 14
  font(17, true, NAVY)
  pdf.text(`Итого к оплате: ${rub(inv.totalAmount)} руб.`, M + CONTENT_W, y, { align: 'right' })
  y += 8
  noteLines.forEach((lines, i) => {
    font(8, false, i === 0 ? MUTED : INK)
    pdf.text(lines, M, y)
    y += lines.length * 4.4 + 3
  })

  /* ---------- Подвал на каждой странице ---------- */
  const pages = pdf.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p)
    font(7.5, false, MUTED)
    pdf.text('Учебный документ / Вымышленные реквизиты / Не для реальных платежей', M, FOOTER_Y)
    pdf.text(String(p), M + CONTENT_W, FOOTER_Y, { align: 'right' })
  }
  return pdf
}
