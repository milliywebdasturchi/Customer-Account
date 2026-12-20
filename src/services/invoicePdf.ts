import { jsPDF } from 'jspdf'
import type { InvoiceDocument } from '../types'
import { formatDate, formatMoney } from '../domain/format'
import { PAYMENT_STATUS } from '../domain/labels'

/** Base64-содержимое TTF-шрифтов с кириллицей и знаком ₹ (DejaVu Sans). */
export interface PdfFonts {
  regular: string
  bold: string
}

const FONT = 'DejaVuSans'
const NAVY: [number, number, number] = [23, 48, 90]
const INK: [number, number, number] = [30, 41, 59]
const MUTED: [number, number, number] = [100, 116, 139]
const LINE: [number, number, number] = [214, 222, 234]
const TONES: Record<string, [number, number, number]> = {
  success: [22, 135, 74], warning: [180, 110, 6], danger: [200, 40, 40], info: [39, 76, 136], neutral: [100, 116, 139],
}

const PAGE_W = 210
const PAGE_H = 297
const M = 15
const CONTENT_W = PAGE_W - M * 2
const FOOTER_Y = PAGE_H - 12
const BOTTOM_LIMIT = PAGE_H - 22

// Колонки таблицы (мм): №, наименование, количество, цена, сумма.
const COLS = { n: M, name: M + 9, qty: M + 94, price: M + 140, sum: M + CONTENT_W }

const money = (v: number, c: InvoiceDocument['currency']) => formatMoney(v, c).replace(/\u00A0/g, ' ')

export function renderInvoicePdf(inv: InvoiceDocument, fonts: PdfFonts): jsPDF {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  pdf.addFileToVFS('DejaVuSans.ttf', fonts.regular)
  pdf.addFont('DejaVuSans.ttf', FONT, 'normal')
  pdf.addFileToVFS('DejaVuSans-Bold.ttf', fonts.bold)
  pdf.addFont('DejaVuSans-Bold.ttf', FONT, 'bold')
  pdf.setProperties({ title: `Счёт ${inv.invoiceNumber}`, subject: `Заявка ${inv.requestNumber}`, author: inv.company.name })

  const font = (size: number, bold = false, color: [number, number, number] = INK) => {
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
  font(15, true, [255, 255, 255])
  pdf.text(inv.company.name, M + 19, 16.5)
  font(8, false, [190, 205, 230])
  pdf.text(inv.company.tagline, M + 19, 21.5)
  font(8, false, [190, 205, 230])
  pdf.text('СЧЁТ НА ОПЛАТУ', PAGE_W - M, 13, { align: 'right' })
  font(15, true, [255, 255, 255])
  pdf.text(`№ ${inv.invoiceNumber}`, PAGE_W - M, 20.5, { align: 'right' })
  font(8.5, false, [190, 205, 230])
  pdf.text(`от ${formatDate(inv.invoiceDate)}`, PAGE_W - M, 26, { align: 'right' })

  /* ---------- Реквизиты документа ---------- */
  let y = 44
  const meta: [string, string][] = [
    ['Заявка', inv.requestNumber],
    ['Дата счёта', formatDate(inv.invoiceDate)],
    ['Оплатить до', formatDate(inv.dueDate)],
    ['Валюта', `${inv.currency} (₹)`],
  ]
  const metaW = CONTENT_W / meta.length
  meta.forEach(([label, value], i) => {
    font(7.5, false, MUTED)
    pdf.text(label.toUpperCase(), M + i * metaW, y)
    font(9.5, true)
    pdf.text(value, M + i * metaW, y + 5)
  })
  y += 13
  pdf.setDrawColor(...LINE)
  pdf.setLineWidth(0.3)
  pdf.line(M, y, M + CONTENT_W, y)
  y += 7

  /* ---------- Покупатель и плательщик ---------- */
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
  const yA = party(M, 'Покупатель', [
    inv.customer.company, `Контакт: ${inv.customer.name}`, inv.customer.email, inv.customer.phone, inv.customer.address,
  ])
  const yB = party(M + CONTENT_W / 2 + 4, 'Плательщик', [inv.payer.name, inv.payer.taxId, inv.payer.address])
  y = Math.max(yA, yB) + 4

  /* ---------- Таблица товаров ---------- */
  const tableHeader = () => {
    pdf.setFillColor(238, 243, 250)
    pdf.rect(M, y, CONTENT_W, 8, 'F')
    font(7.5, true, NAVY)
    pdf.text('№', COLS.n + 2, y + 5.3)
    pdf.text('НАИМЕНОВАНИЕ', COLS.name, y + 5.3)
    pdf.text('КОЛ-ВО', COLS.qty, y + 5.3)
    pdf.text('ЦЕНА', COLS.price, y + 5.3, { align: 'right' })
    pdf.text('СУММА', COLS.sum - 2, y + 5.3, { align: 'right' })
    y += 8
  }
  tableHeader()

  for (const line of inv.lines) {
    font(8.5, true)
    const nameLines = wrap(line.name, 80)
    font(7)
    const extra: string[] = []
    if (line.requestedName) extra.push(...wrap(`Запрошено: ${line.requestedName}`, 82))
    extra.push(...wrap(`Поставщик: ${line.supplierName}`, 82))
    const rowH = Math.max(nameLines.length * 4 + extra.length * 3.1 + 3.5, 10)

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

  /* ---------- Итоги и реквизиты ---------- */
  const blockH = 42
  if (y + blockH + 8 > FOOTER_Y - 6) {
    pdf.addPage()
    y = 20
  }
  y += 8
  const status = PAYMENT_STATUS[inv.paymentStatus]

  // Банковские (демо) реквизиты — слева
  font(7.5, false, MUTED)
  pdf.text('ПЛАТЁЖНЫЕ РЕКВИЗИТЫ (ДЕМО)', M, y)
  const b = inv.company.bank
  const bankRows: [string, string][] = [
    ['Банк', b.name], ['Получатель', b.accountName], ['Счёт', b.account], ['IFSC', b.ifsc], ['UPI', b.upi],
  ]
  bankRows.forEach(([k, v], i) => {
    font(8, false, MUTED)
    pdf.text(k, M, y + 6 + i * 5)
    font(8.5)
    pdf.text(v, M + 24, y + 6 + i * 5)
  })

  // Суммы — справа
  const tx = M + 100
  const rx = M + CONTENT_W
  const row = (label: string, value: string, yy: number, bold = false, color: [number, number, number] = INK) => {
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
  font(7, false, MUTED)
  pdf.text(`Всего позиций: ${inv.lines.length}. Все цены указаны в индийских рупиях (INR, ₹).`, tx, y + 38.5)

  /* ---------- Подвал на каждой странице ---------- */
  const pages = pdf.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p)
    pdf.setDrawColor(...LINE)
    pdf.setLineWidth(0.2)
    pdf.line(M, FOOTER_Y - 4, M + CONTENT_W, FOOTER_Y - 4)
    font(7, false, MUTED)
    pdf.text('Демонстрационный документ: данные вымышлены, реквизиты не предназначены для реальных платежей.', M, FOOTER_Y)
    pdf.text(`${inv.company.email} · ${inv.company.phone}`, M, FOOTER_Y + 4)
    pdf.text(`Страница ${p} из ${pages}`, M + CONTENT_W, FOOTER_Y, { align: 'right' })
  }
  return pdf
}
