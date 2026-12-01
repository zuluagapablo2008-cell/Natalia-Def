import type { Category, Courier, Order, OrderLine, Product, Settings, StatusEvent, Zone } from '../domain/types.ts'

/** Filas tal como vienen de Supabase. Los nombres siguen supabase/schema.sql. */
export interface SettingsRow { open: boolean; notice: string; hours: string; min_order: number; whatsapp: string; demo_payments: boolean }
export interface CategoryRow { id: string; name: string; slug: string; position: number }
export interface ProductRow {
  id: string; name: string; slug: string; category_id: string; description: string
  images: string[]; presentations: { id: string; label: string; price: number }[]
  active: boolean; featured: boolean; created_at: string
}
export interface CostRow { product_id: string; costs: Record<string, number> }
export interface ZoneRow { id: string; name: string; fee: number }
export interface CourierRow { id: string; name: string; phone: string }
export interface OrderRow {
  id: string; num: number; code: string; created_at: string; updated_at: string
  customer_name: string; customer_phone: string; customer_email: string
  zone_id: string; zone_name: string; address: string; notes: string
  lines: OrderLine[]; subtotal: number; delivery: number; total: number
  payment_method: Order['payment']['method']; payment_status: Order['payment']['status']
  payment_reference: string | null; paid_at: string | null
  status: Order['status']; courier_id: string | null; history: StatusEvent[]
}

export const rowToSettings = (r: SettingsRow): Settings => ({
  open: r.open, notice: r.notice, hours: r.hours, minOrder: r.min_order, whatsapp: r.whatsapp, demoPayments: r.demo_payments,
})

export function settingsToRow(p: Partial<Settings>): Partial<SettingsRow> {
  const r: Partial<SettingsRow> = {}
  if (p.open !== undefined) r.open = p.open
  if (p.notice !== undefined) r.notice = p.notice
  if (p.hours !== undefined) r.hours = p.hours
  if (p.minOrder !== undefined) r.min_order = p.minOrder
  if (p.whatsapp !== undefined) r.whatsapp = p.whatsapp
  return r
}

export const rowToCategory = (r: CategoryRow): Category => ({ ...r })

/** Sin costos para el cliente: el costo queda en 0 y solo la dueña lo ve con los suyos. */
export const rowToProduct = (r: ProductRow, costs: Record<string, number> = {}): Product => ({
  id: r.id, name: r.name, slug: r.slug, categoryId: r.category_id, description: r.description,
  images: r.images ?? [], active: r.active, featured: r.featured, createdAt: r.created_at,
  presentations: (r.presentations ?? []).map(x => ({ id: x.id, label: x.label, price: x.price, cost: costs[x.id] ?? 0 })),
})

export const productToRow = (p: Product): Omit<ProductRow, 'created_at'> => ({
  id: p.id, name: p.name, slug: p.slug, category_id: p.categoryId, description: p.description,
  images: p.images, active: p.active, featured: p.featured,
  presentations: p.presentations.map(x => ({ id: x.id, label: x.label, price: x.price })),
})

export const costsOf = (p: Product): CostRow => ({
  product_id: p.id, costs: Object.fromEntries(p.presentations.map(x => [x.id, x.cost])),
})

export const rowToZone = (r: ZoneRow): Zone => ({ ...r })
export const rowToCourier = (r: CourierRow): Courier => ({ ...r })

export const rowToOrder = (r: OrderRow): Order => ({
  id: r.id, num: r.num, code: r.code, createdAt: r.created_at,
  customer: { name: r.customer_name, phone: r.customer_phone, email: r.customer_email },
  zoneId: r.zone_id, zoneName: r.zone_name, address: r.address, notes: r.notes,
  lines: r.lines ?? [], subtotal: r.subtotal, delivery: r.delivery, total: r.total,
  payment: { method: r.payment_method, status: r.payment_status, reference: r.payment_reference ?? '', paidAt: r.paid_at ?? undefined },
  status: r.status, courierId: r.courier_id, history: r.history ?? [],
})

/** Lo que devuelven place_order, get_order y demo_settle_payment ya viene con la forma de Order. */
export const jsonToOrder = (j: Order): Order => ({
  ...j,
  num: Number(j.num),
  payment: { ...j.payment, reference: j.payment.reference ?? '', paidAt: j.payment.paidAt ?? undefined },
  history: j.history ?? [],
})
