import { isPaid } from './orders.ts'
import { isoDay } from './util.ts'
import type { Order } from './types.ts'

/** Límites en hora local a partir de dos fechas yyyy-mm-dd. Vacío es sin límite. */
export function rangeOf(from: string, to: string) {
  return {
    desde: from ? new Date(from + 'T00:00:00') : null,
    hasta: to ? new Date(to + 'T23:59:59.999') : null,
  }
}

/** Ventas del periodo: pedidos pagados y no cancelados. */
export function salesIn(orders: Order[], from: string, to: string) {
  const { desde, hasta } = rangeOf(from, to)
  return orders
    .filter(o => isPaid(o) && o.status !== 'cancelado')
    .filter(o => {
      const d = new Date(o.createdAt)
      return !(desde && d < desde) && !(hasta && d > hasta)
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export const costOf = (o: Order) => o.lines.reduce((s, l) => s + l.qty * l.unitCost, 0)

export interface ProductSales {
  name: string
  presentation: string
  qty: number
  revenue: number
  cost: number
  profit: number
}

export interface Report {
  orders: Order[]
  /** Valor de los productos, sin domicilios. */
  sales: number
  delivery: number
  /** Todo lo cobrado, productos más domicilios. */
  collected: number
  cost: number
  /** Ventas menos costo de los productos. */
  profit: number
  margin: number
  count: number
  avgTicket: number
  byDay: { day: string; sales: number; count: number }[]
  byProduct: ProductSales[]
  /** Cómo pagaron: en línea o contra entrega. */
  byPayment: { id: 'linea' | 'contraentrega'; label: string; count: number; total: number }[]
  /** Pedidos y valor cobrado por zona de domicilio, de la que más vende a la que menos. */
  byZone: { name: string; count: number; total: number }[]
}

export function buildReport(all: Order[], from: string, to: string): Report {
  const orders = salesIn(all, from, to)
  const sales = orders.reduce((s, o) => s + o.subtotal, 0)
  const delivery = orders.reduce((s, o) => s + o.delivery, 0)
  const cost = orders.reduce((s, o) => s + costOf(o), 0)

  // Días con cero ventas también aparecen, para que la gráfica no salte días.
  const days = new Map<string, { sales: number; count: number }>()
  const { desde, hasta } = rangeOf(from, to)
  const start = desde ?? (orders[0] ? new Date(orders[0].createdAt) : null)
  const end = hasta ?? (orders.length ? new Date(orders[orders.length - 1].createdAt) : null)
  if (start && end) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate())
    for (let i = 0; d <= end && i < 400; i++, d.setDate(d.getDate() + 1)) days.set(isoDay(d), { sales: 0, count: 0 })
  }
  for (const o of orders) {
    const k = isoDay(new Date(o.createdAt))
    const v = days.get(k) ?? { sales: 0, count: 0 }
    v.sales += o.subtotal
    v.count += 1
    days.set(k, v)
  }

  const prod = new Map<string, ProductSales>()
  for (const o of orders) {
    for (const l of o.lines) {
      const k = `${l.productId}:${l.presentationId}`
      const v = prod.get(k) ?? { name: l.name, presentation: l.presentation, qty: 0, revenue: 0, cost: 0, profit: 0 }
      v.qty += l.qty
      v.revenue += l.qty * l.unit
      v.cost += l.qty * l.unitCost
      v.profit = v.revenue - v.cost
      prod.set(k, v)
    }
  }

  const pay = { linea: { count: 0, total: 0 }, contraentrega: { count: 0, total: 0 } }
  const zones = new Map<string, { name: string; count: number; total: number }>()
  for (const o of orders) {
    const p = pay[o.payment.method === 'contraentrega' ? 'contraentrega' : 'linea']
    p.count += 1
    p.total += o.subtotal + o.delivery
    const z = zones.get(o.zoneName) ?? { name: o.zoneName || 'Sin zona', count: 0, total: 0 }
    z.count += 1
    z.total += o.subtotal + o.delivery
    zones.set(o.zoneName, z)
  }

  return {
    orders,
    sales,
    delivery,
    collected: sales + delivery,
    cost,
    profit: sales - cost,
    margin: sales ? (sales - cost) / sales : 0,
    count: orders.length,
    avgTicket: orders.length ? (sales + delivery) / orders.length : 0,
    byDay: [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, v]) => ({ day, ...v })),
    byProduct: [...prod.values()].sort((a, b) => b.revenue - a.revenue),
    byPayment: [
      { id: 'linea', label: 'Pago en línea', ...pay.linea },
      { id: 'contraentrega', label: 'Contra entrega', ...pay.contraentrega },
    ],
    byZone: [...zones.values()].sort((a, b) => b.total - a.total),
  }
}
