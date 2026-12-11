import { BRAND } from '../brand.ts'
import { costOf, type Report } from '../domain/report.ts'
import { STATUS_LABEL } from '../domain/orders.ts'

const MONEY = '"$"#,##0'

/** Arma el Excel del reporte. exceljs se carga solo cuando se descarga, para no hacer lenta la tienda. */
export async function reportWorkbook(r: Report, from: string, to: string) {
  const { default: ExcelJS } = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = BRAND.name

  const style = (ws: import('exceljs').Worksheet) => {
    const head = ws.getRow(1)
    head.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0E3B43' } }
    head.alignment = { vertical: 'middle' }
    head.height = 22
    ws.views = [{ state: 'frozen', ySplit: 1 }]
  }

  const res = wb.addWorksheet('Resumen')
  res.columns = [{ header: 'Concepto', key: 'k', width: 30 }, { header: 'Valor', key: 'v', width: 18 }]
  const rows: [string, number | string, boolean?][] = [
    ['Periodo', `${from || 'inicio'} a ${to || 'hoy'}`],
    ['Pedidos', r.count],
    ['Ventas de productos', r.sales, true],
    ['Domicilios cobrados', r.delivery, true],
    ['Total cobrado', r.collected, true],
    ['Costo de los productos', r.cost, true],
    ['Ganancia', r.profit, true],
    ['Margen', `${Math.round(r.margin * 100)} %`],
    ['Ticket promedio', Math.round(r.avgTicket), true],
  ]
  rows.forEach(([k, v, m]) => { const row = res.addRow({ k, v }); if (m) row.getCell('v').numFmt = MONEY })
  style(res)

  const ped = wb.addWorksheet('Pedidos')
  ped.columns = [
    { header: 'Número', key: 'num', width: 10 },
    { header: 'Fecha', key: 'fecha', width: 18 },
    { header: 'Cliente', key: 'cliente', width: 24 },
    { header: 'Celular', key: 'cel', width: 14 },
    { header: 'Zona', key: 'zona', width: 18 },
    { header: 'Dirección', key: 'dir', width: 30 },
    { header: 'Productos', key: 'prod', width: 50 },
    { header: 'Subtotal', key: 'sub', width: 13, style: { numFmt: MONEY } },
    { header: 'Domicilio', key: 'dom', width: 12, style: { numFmt: MONEY } },
    { header: 'Total', key: 'total', width: 13, style: { numFmt: MONEY } },
    { header: 'Costo', key: 'costo', width: 13, style: { numFmt: MONEY } },
    { header: 'Ganancia', key: 'gan', width: 13, style: { numFmt: MONEY } },
    { header: 'Medio de pago', key: 'pago', width: 14 },
    { header: 'Estado', key: 'estado', width: 14 },
    { header: 'Factura', key: 'factura', width: 12 },
    { header: 'Documento', key: 'doc', width: 18 },
    { header: 'Nombre o razón social', key: 'fnombre', width: 26 },
    { header: 'Correo factura', key: 'fcorreo', width: 24 },
    { header: 'Número de factura', key: 'fnum', width: 16 },
  ]
  for (const o of r.orders) {
    const cost = costOf(o)
    ped.addRow({
      num: o.num, fecha: new Date(o.createdAt), cliente: o.customer.name, cel: o.customer.phone, zona: o.zoneName,
      dir: o.address, prod: o.lines.map(l => `${l.qty} x ${l.name} ${l.presentation}`).join(', '),
      sub: o.subtotal, dom: o.delivery, total: o.total, costo: cost, gan: o.subtotal - cost,
      pago: o.payment.method.toUpperCase(), estado: STATUS_LABEL[o.status],
      factura: o.invoice.status === 'no_aplica' ? '' : o.invoice.status === 'emitida' ? 'Emitida' : 'Pendiente',
      doc: o.billing ? `${o.billing.docType} ${o.billing.docNumber}` : '',
      fnombre: o.billing?.name ?? '', fcorreo: o.billing?.email ?? '', fnum: o.invoice.number ?? '',
    }).getCell('fecha').numFmt = 'dd/mm/yyyy hh:mm'
  }
  style(ped)

  const pro = wb.addWorksheet('Productos vendidos')
  pro.columns = [
    { header: 'Producto', key: 'n', width: 32 },
    { header: 'Presentación', key: 'p', width: 14 },
    { header: 'Unidades', key: 'q', width: 11 },
    { header: 'Ventas', key: 'v', width: 14, style: { numFmt: MONEY } },
    { header: 'Costo', key: 'c', width: 14, style: { numFmt: MONEY } },
    { header: 'Ganancia', key: 'g', width: 14, style: { numFmt: MONEY } },
  ]
  r.byProduct.forEach(p => pro.addRow({ n: p.name, p: p.presentation, q: p.qty, v: p.revenue, c: p.cost, g: p.profit }))
  style(pro)

  const dia = wb.addWorksheet('Ventas por día')
  dia.columns = [
    { header: 'Día', key: 'd', width: 14 },
    { header: 'Pedidos', key: 'n', width: 10 },
    { header: 'Ventas', key: 'v', width: 14, style: { numFmt: MONEY } },
  ]
  r.byDay.forEach(d => dia.addRow({ d: new Date(d.day + 'T12:00:00'), n: d.count, v: d.sales }).getCell('d').numFmt = 'dd/mm/yyyy')
  style(dia)

  const buf = await wb.xlsx.writeBuffer()
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
