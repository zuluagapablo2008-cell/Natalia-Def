import type {
  Billing, CashMethod, Category, ChatMessage, Courier, InvoiceStatus, MovementKind, Order, OrderLine, Product, Settings, StatusEvent,
  StockItem, StockMovement, Zone,
} from '../domain/types.ts'

/** Filas tal como vienen de Supabase. Los nombres siguen supabase/schema.sql. */
export interface SettingsRow {
  open: boolean; notice: string; hours: string; min_order: number; whatsapp: string; demo_payments: boolean
  store_name: string; tagline: string; hero_title: string; hero_text: string; hero_product_id: string | null
  closed_message: string; city: string; address: string; email: string; instagram: string; facebook: string; tiktok: string
  free_delivery_from: number; low_stock_default: number; sell_without_stock: boolean; policies: string; billing_enabled: boolean
  cod_enabled: boolean
}

/** Las columnas de ajustes que lee la app, en el orden de SettingsRow. */
export const SETTINGS_COLUMNS = 'open, notice, hours, min_order, whatsapp, demo_payments, store_name, tagline, hero_title, hero_text, ' +
  'hero_product_id, closed_message, city, address, email, instagram, facebook, tiktok, free_delivery_from, low_stock_default, ' +
  'sell_without_stock, policies, billing_enabled, cod_enabled'

/** Qué columna guarda cada ajuste. demoPayments no está: lo cambia solo la configuración de Wompi. */
const SETTINGS_MAP: Partial<Record<keyof Settings, keyof SettingsRow>> = {
  open: 'open', notice: 'notice', hours: 'hours', minOrder: 'min_order', whatsapp: 'whatsapp',
  storeName: 'store_name', tagline: 'tagline', heroTitle: 'hero_title', heroText: 'hero_text', heroProductId: 'hero_product_id',
  closedMessage: 'closed_message', city: 'city', address: 'address', email: 'email', instagram: 'instagram',
  facebook: 'facebook', tiktok: 'tiktok', freeDeliveryFrom: 'free_delivery_from', lowStockDefault: 'low_stock_default',
  sellWithoutStock: 'sell_without_stock', policies: 'policies', billingEnabled: 'billing_enabled', codEnabled: 'cod_enabled',
}
export interface InventoryRow { product_id: string; presentation_id: string; tracked: boolean; stock: number; min_stock: number }
export interface MovementRow {
  id: number; product_id: string; presentation_id: string; change: number; stock_after: number; kind: MovementKind
  note: string; unit_cost: number | null; order_num: number | null; created_at: string
}
export interface CategoryRow { id: string; name: string; slug: string; position: number }
export interface ProductRow {
  id: string; name: string; slug: string; category_id: string; description: string
  images: string[]; presentations: { id: string; label: string; price: number }[]
  active: boolean; featured: boolean; created_at: string
}
export interface CostRow { product_id: string; costs: Record<string, number> }
export interface ZoneRow { id: string; name: string; fee: number }
export interface CourierRow { id: string; name: string; phone: string; access_token?: string }
export interface OrderRow {
  id: string; num: number; code: string; created_at: string; updated_at: string
  customer_name: string; customer_phone: string; customer_email: string
  zone_id: string; zone_name: string; address: string; notes: string
  lines: OrderLine[]; subtotal: number; delivery: number; total: number
  payment_method: Order['payment']['method']; payment_status: Order['payment']['status']
  payment_reference: string | null; paid_at: string | null
  status: Order['status']; courier_id: string | null; history: StatusEvent[]
  billing: Billing | null; invoice_status: InvoiceStatus; invoice_number: string | null; invoice_at: string | null
  stock_applied: boolean
  cash_method: CashMethod | null; delivery_token: string; owner_unread: number; customer_unread: number
}
export interface MessageRow { id: number; order_id: string; sender: 'cliente' | 'tienda'; body: string; created_at: string }

export const rowToMessage = (r: MessageRow): ChatMessage => ({ id: String(r.id), sender: r.sender, body: r.body, at: r.created_at })

export const rowToSettings = (r: SettingsRow): Settings => ({
  open: r.open, notice: r.notice, hours: r.hours, minOrder: r.min_order, whatsapp: r.whatsapp, demoPayments: r.demo_payments,
  storeName: r.store_name, tagline: r.tagline, heroTitle: r.hero_title, heroText: r.hero_text, heroProductId: r.hero_product_id,
  closedMessage: r.closed_message, city: r.city, address: r.address, email: r.email, instagram: r.instagram,
  facebook: r.facebook, tiktok: r.tiktok, freeDeliveryFrom: r.free_delivery_from, lowStockDefault: r.low_stock_default,
  sellWithoutStock: r.sell_without_stock, policies: r.policies, billingEnabled: r.billing_enabled, codEnabled: r.cod_enabled ?? true,
})

export function settingsToRow(p: Partial<Settings>): Record<string, unknown> {
  const r: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(p)) {
    const col = SETTINGS_MAP[k as keyof Settings]
    if (col && v !== undefined) r[col] = v
  }
  return r
}

export const rowToStock = (r: InventoryRow): StockItem => ({
  productId: r.product_id, presentationId: r.presentation_id, tracked: r.tracked, stock: r.stock, minStock: r.min_stock,
})

export const rowToMovement = (r: MovementRow): StockMovement => ({
  id: String(r.id), productId: r.product_id, presentationId: r.presentation_id, change: r.change, stockAfter: r.stock_after,
  kind: r.kind, note: r.note, unitCost: r.unit_cost, orderNum: r.order_num, createdAt: r.created_at,
})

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
export const rowToCourier = (r: CourierRow): Courier => ({ id: r.id, name: r.name, phone: r.phone, token: r.access_token })

export const rowToOrder = (r: OrderRow): Order => ({
  id: r.id, num: r.num, code: r.code, createdAt: r.created_at,
  customer: { name: r.customer_name, phone: r.customer_phone, email: r.customer_email },
  zoneId: r.zone_id, zoneName: r.zone_name, address: r.address, notes: r.notes,
  lines: r.lines ?? [], subtotal: r.subtotal, delivery: r.delivery, total: r.total,
  payment: { method: r.payment_method, status: r.payment_status, reference: r.payment_reference ?? '', paidAt: r.paid_at ?? undefined, cashMethod: r.cash_method ?? null },
  status: r.status, courierId: r.courier_id, history: r.history ?? [],
  billing: r.billing ?? null,
  invoice: { status: r.invoice_status ?? 'no_aplica', number: r.invoice_number ?? null, at: r.invoice_at ?? null },
  stockApplied: r.stock_applied,
  deliveryToken: r.delivery_token,
  ownerUnread: r.owner_unread ?? 0,
  customerUnread: r.customer_unread ?? 0,
})

/** Lo que devuelven place_order, get_order y demo_settle_payment ya viene con la forma de Order. */
type OrderJson = Order & { unread?: number; messages?: { id: number | string; sender: 'cliente' | 'tienda'; body: string; at: string }[] }

export const jsonToOrder = (j: OrderJson): Order => ({
  ...j,
  customerUnread: j.unread ?? j.customerUnread ?? 0,
  messages: j.messages?.map(m => ({ ...m, id: String(m.id) })),
  num: Number(j.num),
  payment: { ...j.payment, reference: j.payment.reference ?? '', paidAt: j.payment.paidAt ?? undefined, cashMethod: j.payment.cashMethod ?? null },
  history: j.history ?? [],
  billing: j.billing ?? null,
  invoice: j.invoice ?? { status: 'no_aplica', number: null, at: null },
})
