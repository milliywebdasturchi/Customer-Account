import { jsPDF } from 'jspdf'
import type { InvoiceDocument } from '../types'
import { formatMoney } from '../domain/format'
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
const LINE: RGB = [214, 222, 234]
const TONES: Record<string, RGB> = {
  success: [22, 135, 74], warning: [180, 110, 6], danger: [200, 40, 40], info: [39, 76, 136], neutral: [100, 116, 139],
}

const PAGE_W = 210
const PAGE_H = 297
const M = 15
const CONTENT_W = PAGE_W - M * 2
const FOOTER_Y = PAGE_H - 12
const BOTTOM_LIMIT = PAGE_H - 22

// Колонки таблицы (мм): №, наименование, количество, цена, сумма.
const COLS = { n: M, name: M + 9, qty: M + 100, price: M + 142, sum: M + CONTENT_W }

const money = (v: number, c: InvoiceDocument['currency']) => formatMoney(v, c).replace(/\u00A0/g, ' ')

export function renderInvoicePdf(inv: InvoiceDocument, fonts: PdfFonts): jsPDF {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  pdf.addFileToVFS('DejaVuSans.ttf', fonts.regular)
  pdf.addFont('DejaVuSans.ttf', FONT, 'normal')
  pdf.addFileToVFS('DejaVuSans-Bold.ttf', fonts.bold)
  pdf.addFont('DejaVuSans-Bold.ttf', FONT, 'bold')
  pdf.setProperties({ title: `Счёт ${inv.invoiceNumber}`, subject: `Заявка №${inv.requestNumber}`, author: inv.company.name })

  const font = (size: number, bold = false, color: RGB = INK) => {
    pdf.setFont(FONT, bold ? 'bold' : 'normal')
    pdf.setFontSize(size)
    pdf.setTextColor(...color)
  }
  const wrap = (text: string, width: number) => pdf.splitTextToSize(text, width) as string[]

  /* ---------- Шапка ---------- */
  pdf.setFillColor(...NAVY)
  pdf.rect(0, 0, PAGE_W, 34, 'F')
  pdf.setFillColor(255, 255, 255)
  pdf.roundedRect(M, 10, 14, 14, 3, 3, 'F')
  pdf.setDrawColor(...NAVY)
  pdf.setLineWidth(1)
  pdf.setLineCap('round')
  pdf.line(18.5, 14.5, 25.5, 14.5)
  pdf.line(18.5, 17.5, 25.5, 17.5)
  pdf.line(18.5, 20.5, 22.5, 20.5)
  font(13, true, [255, 255, 255])
  pdf.text(inv.company.name, M + 19, 16.5)
  font(7.5, false, [190, 205, 230])
  pdf.text(inv.company.tagline, M + 19, 21.5)
  font(8, false, [190, 205, 230])
  pdf.text('УЧЕБНЫЙ СЧЁТ', PAGE_W - M, 13, { align: 'right' })
  font(15, true, [255, 255, 255])
  pdf.text(inv.invoiceNumber, PAGE_W - M, 20.5, { align: 'right' })
  font(8.5, false, [190, 205, 230])
  pdf.text(`Заявка №${inv.requestNumber}`, PAGE_W - M, 26, { align: 'right' })

  /* ---------- Предупреждение об учебном характере ---------- */
  let y = 42
  pdf.setFillColor(255, 243, 214)
  pdf.setDrawColor(245, 213, 140)
  pdf.setLineWidth(0.3)
  pdf.roundedRect(M, y, CONTENT_W, 9, 1.5, 1.5, 'FD')
  font(8.5, true, [120, 74, 6])
  pdf.text('ВЫМЫШЛЕННЫЕ ДАННЫЕ. НЕ ДЛЯ РЕАЛЬНЫХ ПЛАТЕЖЕЙ.', M + 4, y + 5.8)
  y += 15

  /* ---------- Поставщик, покупатель, плательщик ---------- */
  const colW = CONTENT_W / 2 - 4
  const party = (x: number, title: string, rows: string[]) => {
    font(7.5, false, MUTED)
    pdf.text(title.toUpperCase(), x, y)
    let yy = y + 5
    rows.forEach((row, i) => {
      font(i === 0 ? 10 : 8.5, i === 0)
      const lines = wrap(row, colW)
      pdf.text(lines, x, yy)
      yy += lines.length * (i === 0 ? 4.8 : 4.1)
    })
    return yy
  }
  const yA = party(M, 'Поставщик', [inv.company.name, 'Вымышленная организация. Банковские реквизиты не указаны: документ учебный.'])
  const yB = party(M + CONTENT_W / 2 + 4, 'Плательщик', [
    inv.payer.name, `Тестовые ИНН ${inv.payer.inn} / КПП ${inv.payer.kpp}`, inv.payer.address, inv.payer.email,
  ])
  y = Math.max(yA, yB) + 3

  /* ---------- Таблица товаров ---------- */
  const tableHeader = () => {
    pdf.setFillColor(238, 243, 250)
    pdf.rect(M, y, CONTENT_W, 8, 'F')
    font(7.5, true, NAVY)
    pdf.text('№', COLS.n + 2, y + 5.3)
    pdf.text('ТОВАР ПОСТАВЩИКА', COLS.name, y + 5.3)
    pdf.text('КОЛ-ВО', COLS.qty, y + 5.3)
    pdf.text('ЦЕНА', COLS.price, y + 5.3, { align: 'right' })
    pdf.text('СУММА', COLS.sum - 2, y + 5.3, { align: 'right' })
    y += 8
  }
  tableHeader()

  for (const line of inv.lines) {
    font(8.5, true)
    const nameLines = wrap(line.name, 86)
    font(7)
    const extra = [...wrap(`Артикул: ${line.sku}`, 86)]
    if (line.requestedName) extra.push(...wrap(`Запрошено: ${line.requestedName}`, 86))
    const rowH = Math.max(nameLines.length * 4 + extra.length * 3.1 + 2.6, 9.5)

    if (y + rowH > BOTTOM_LIMIT) {
      pdf.addPage()
      y = 20
      tableHeader()
    }
    font(8.5)
    pdf.text(String(line.index), COLS.n + 2, y + 5)
    font(8.5, true)
    pdf.text(nameLines, COLS.name, y + 5)
    font(7, false, MUTED)
    pdf.text(extra, COLS.name, y + 5 + nameLines.length * 4 - 0.4)
    font(8.5)
    pdf.text(`${line.quantity} ${line.unit}`, COLS.qty, y + 5)
    pdf.text(money(line.unitPrice, inv.currency), COLS.price, y + 5, { align: 'right' })
    font(8.5, true)
    pdf.text(money(line.totalPrice, inv.currency), COLS.sum - 2, y + 5, { align: 'right' })
    y += rowH
    pdf.setDrawColor(...LINE)
    pdf.setLineWidth(0.2)
    pdf.line(M, y, M + CONTENT_W, y)
  }

  /* ---------- Итоги и примечания ---------- */
  const status = PAYMENT_STATUS[inv.paymentStatus]
  const notes = [inv.note, ...inv.excluded.map((e) => `Позиция ${e.index}: ${e.name}, ${e.quantity} ${e.unit} — ожидает подбора, в счёт и итог не включена.`)].filter(Boolean)
  font(7.5)
  const noteLines = notes.flatMap((n) => wrap(n, 90))
  const blockH = Math.max(32, 8 + noteLines.length * 3.6)
  if (y + blockH + 8 > FOOTER_Y - 6) {
    pdf.addPage()
    y = 20
  }
  y += 8

  font(7.5, false, MUTED)
  pdf.text('ПРИМЕЧАНИЯ', M, y)
  font(8, false, INK)
  pdf.text(noteLines, M, y + 5)
  font(7.5, false, MUTED)
  pdf.text('Учебная сумма; отдельное начисление НДС не предусмотрено.', M, y + 5 + noteLines.length * 3.6 + 2)

  const tx = M + 104
  const rx = M + CONTENT_W
  const row = (label: string, value: string, yy: number, bold = false, color: RGB = INK) => {
    font(8.5, false, MUTED)
    pdf.text(label, tx, yy)
    font(bold ? 10 : 8.5, bold, color)
    pdf.text(value, rx, yy, { align: 'right' })
  }
  pdf.setFillColor(238, 243, 250)
  pdf.roundedRect(tx - 4, y - 4, rx - tx + 8, 16, 2, 2, 'F')
  font(8.5, true, NAVY)
  pdf.text('ИТОГО К ОПЛАТЕ', tx, y + 2.5)
  font(14, true, NAVY)
  pdf.text(money(inv.totalAmount, inv.currency), rx, y + 8, { align: 'right' })
  row('Оплачено', money(inv.paidAmount, inv.currency), y + 19)
  row('Остаток к оплате', money(inv.balance, inv.currency), y + 25, true)
  row('Статус оплаты', status.label, y + 32, true, TONES[status.tone])

  /* ---------- Подвал на каждой странице ---------- */
  const pages = pdf.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p)
    pdf.setDrawColor(...LINE)
    pdf.setLineWidth(0.2)
    pdf.line(M, FOOTER_Y - 4, M + CONTENT_W, FOOTER_Y - 4)
    font(7, false, MUTED)
    pdf.text('Учебный документ / Вымышленные реквизиты / Не для реальных платежей', M, FOOTER_Y)
    pdf.text(`Страница ${p} из ${pages}`, M + CONTENT_W, FOOTER_Y, { align: 'right' })
  }
  return pdf
}
