import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import { stockKey } from '../domain/inventory.ts'
import { advance, cancel, canCancel, isConfirmed } from '../domain/orders.ts'
import { defaultSettings } from '../domain/seed.ts'
import { uid } from '../domain/util.ts'
import type {
  CashMethod, Catalog, Category, Courier, DeliveryAction, DeliveryView, InvoiceStatus, Order, OrderDraft, PaymentMethod, Product,
  Settings, Zone,
} from '../domain/types.ts'
import {
  costsOf, jsonToOrder, productToRow, rowToCategory, rowToCourier, rowToMovement, rowToOrder, rowToProduct, rowToSettings,
  rowToStock, rowToZone, settingsToRow, SETTINGS_COLUMNS, type CategoryRow, type CostRow, type CourierRow, type InventoryRow,
  rowToMessage, type MessageRow, type MovementRow, type OrderRow, type ProductRow, type SettingsRow, type ZoneRow,
} from './supabaseMappers.ts'
import { StoreError, type ShopStore, type Snapshot } from './store.ts'

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
/** La llave publicable o la anon key. Las dos son seguras en el navegador: la seguridad la pone RLS. */
export const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()
export const supabaseConfigured = SUPABASE_URL.length > 0 && SUPABASE_KEY.length > 0

const BUCKET = 'productos'
/** El tiempo real es lo principal. Esto es el respaldo por si el celular pierde la conexión sin avisar. */
const POLL_MS = 15000
const ORDER_LIMIT = 3000
const OUTDATED_DB = 'Falta actualizar la base de datos: en Supabase, SQL Editor, ejecuta completo el archivo supabase/schema.sql.'

type PgError = { message?: string; code?: string; status?: number } | null

function fail(e: PgError, fallback = 'No se pudo completar. Revisa tu conexión e intenta de nuevo.'): never {
  if (e?.code === 'PGRST202' || e?.code === '42883' || e?.code === '42703' || e?.code === 'PGRST204') throw new StoreError(OUTDATED_DB)
  if (e?.code === '23503') throw new StoreError('Esta categoría tiene productos. Muévelos a otra categoría antes de borrarla.')
  if (e?.code === '23505') throw new StoreError('Ya existe otro con ese nombre.')
  throw new StoreError(e?.message && !/fetch|network|failed/i.test(e.message) ? e.message : fallback)
}

function signInMessage(e: { code?: string; status?: number }) {
  if (e.code === 'email_not_confirmed') return 'Esta cuenta aún no está confirmada. Confírmala en Supabase e intenta de nuevo.'
  if (e.code === 'invalid_credentials' || e.status === 400) return 'Correo o contraseña incorrectos.'
  if (e.status === 429) return 'Demasiados intentos. Espera un momento e intenta de nuevo.'
  return 'No pudimos iniciar sesión. Revisa tu conexión e intenta de nuevo.'
}

const emptyCatalog = (): Catalog => ({
  categories: [], products: [], zones: [], couriers: [], settings: defaultSettings(), inventory: [], soldOut: [],
})

function passwordMessage(e: { code?: string; message?: string }) {
  if (e.code === 'weak_password') return 'La contraseña es muy débil. Usa al menos 8 caracteres, con letras y números.'
  if (e.code === 'same_password') return 'La contraseña nueva debe ser distinta a la actual.'
  if (e.code === 'reauthentication_needed') return 'Por seguridad, sal del panel, vuelve a entrar e intenta de nuevo.'
  return 'No se pudo cambiar la contraseña. Intenta de nuevo.'
}

/**
 * Datos en Supabase. El catálogo es público, la dueña entra con correo y contraseña
 * y debe estar en la tabla owners. Los clientes crean y consultan pedidos con las funciones
 * de supabase/schema.sql, que calculan los precios con los del catálogo.
 */
export class SupabaseStore implements ShopStore {
  readonly backend = 'supabase' as const
  private sb: SupabaseClient
  private listeners = new Set<() => void>()
  private snap: Snapshot = { ready: false, catalog: emptyCatalog(), orders: [], authorized: false, error: null }
  private rows: { products: ProductRow[]; costs: Record<string, Record<string, number>> } = { products: [], costs: {} }
  /** Pedidos de la dueña. */
  private ownerOrders: Order[] = []
  /** Pedidos que un cliente consultó con su código. */
  private lookups = new Map<string, Order>()
  private publicChannel: RealtimeChannel | null = null
  private ownerChannel: RealtimeChannel | null = null
  private lastUpdate = ''
  private catalogTimer: ReturnType<typeof setTimeout> | null = null
  private stockTimer: ReturnType<typeof setTimeout> | null = null
  private loadingOwner = false

  constructor() {
    this.sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { storageKey: 'tienda-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
    setInterval(() => { if (document.visibilityState === 'visible') void this.poll() }, POLL_MS)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void this.poll() })
    void this.init()
  }

  // ---------------------------------------------------------------- estado
  subscribe(l: () => void) { this.listeners.add(l); return () => { this.listeners.delete(l) } }
  getSnapshot() { return this.snap }

  private set(p: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...p }
    this.listeners.forEach(l => l())
  }

  private publishOrders() {
    const byId = new Map<string, Order>()
    for (const o of this.lookups.values()) byId.set(o.id, o)
    for (const o of this.ownerOrders) byId.set(o.id, o) // la versión de la dueña trae costos y domiciliario
    this.set({ orders: [...byId.values()].sort((a, b) => b.num - a.num) })
  }

  private upsertOwnerOrder(o: Order) {
    if (!isConfirmed(o)) return
    this.ownerOrders = [o, ...this.ownerOrders.filter(x => x.id !== o.id)]
    this.publishOrders()
  }

  private setCatalog(patch: Partial<Catalog>) {
    this.set({ catalog: { ...this.snap.catalog, ...patch } })
  }

  private rebuildProducts() {
    this.setCatalog({ products: this.rows.products.map(r => rowToProduct(r, this.rows.costs[r.id])) })
  }

  // ------------------------------------------------------------ arranque
  private async init() {
    try {
      await this.loadCatalog()
      this.subscribePublic()
      const { data } = await this.sb.auth.getSession()
      if (data.session) await this.enterOwner()
      this.sb.auth.onAuthStateChange(event => {
        if (event === 'SIGNED_OUT') this.leaveOwner()
      })
      this.set({ ready: true, error: null })
    } catch (e) {
      console.error('[supabase] arranque', e)
      this.set({ ready: true, error: e instanceof StoreError ? e.message : 'No pudimos conectarnos con la tienda. Revisa tu conexión y recarga la página.' })
    }
  }

  private async loadCatalog() {
    const [s, c, p, z] = await Promise.all([
      this.sb.from('settings').select(SETTINGS_COLUMNS).eq('id', 1).single<SettingsRow>(),
      this.sb.from('categories').select('*').order('position').returns<CategoryRow[]>(),
      this.sb.from('products').select('*').order('name').returns<ProductRow[]>(),
      this.sb.from('zones').select('*').order('name').returns<ZoneRow[]>(),
    ])
    for (const r of [s, c, p, z]) if (r.error) fail(r.error)
    this.rows.products = p.data ?? []
    this.setCatalog({
      settings: rowToSettings(s.data!),
      categories: (c.data ?? []).map(rowToCategory),
      zones: (z.data ?? []).map(rowToZone),
    })
    this.rebuildProducts()
    await this.loadAvailability()
  }

  /** Lo único que la tienda sabe del inventario: qué presentaciones están agotadas. */
  private async loadAvailability() {
    const { data, error } = await this.sb.rpc('availability')
    if (error) return
    const rows = (data ?? []) as { product_id: string; presentation_id: string; available: boolean }[]
    this.setCatalog({ soldOut: rows.filter(r => !r.available).map(r => stockKey(r.product_id, r.presentation_id)) })
  }

  private async loadInventory() {
    if (!this.snap.authorized && !this.loadingOwner) return
    const { data, error } = await this.sb.from('inventory').select('*').returns<InventoryRow[]>()
    if (error) fail(error)
    this.setCatalog({ inventory: (data ?? []).map(rowToStock) })
  }

  private async refreshStock() {
    await Promise.all([this.loadAvailability(), this.loadInventory().catch(() => {})])
  }

  private subscribePublic() {
    const reload = () => {
      if (this.catalogTimer) clearTimeout(this.catalogTimer)
      this.catalogTimer = setTimeout(() => { void this.loadCatalog().catch(() => {}) }, 300)
    }
    this.publicChannel = this.sb.channel('catalogo')
    for (const table of ['settings', 'categories', 'products', 'zones'])
      this.publicChannel.on('postgres_changes', { event: '*', schema: 'public', table }, reload)
    this.publicChannel.subscribe()
  }

  private async enterOwner() {
    const { data: owner, error } = await this.sb.rpc('is_owner')
    if (error) fail(error)
    if (!owner) {
      await this.sb.auth.signOut()
      throw new StoreError('Esta cuenta no tiene acceso al panel.')
    }
    this.loadingOwner = true
    await this.loadInventory().finally(() => { this.loadingOwner = false })
    const [costs, couriers, orders] = await Promise.all([
      this.sb.from('product_costs').select('*').returns<CostRow[]>(),
      this.sb.from('couriers').select('*').order('name').returns<CourierRow[]>(),
      this.sb.from('orders').select('*').or('payment_status.eq.aprobado,payment_method.eq.contraentrega').order('num', { ascending: false }).limit(ORDER_LIMIT).returns<OrderRow[]>(),
    ])
    for (const r of [costs, couriers, orders]) if (r.error) fail(r.error)
    this.rows.costs = Object.fromEntries((costs.data ?? []).map(r => [r.product_id, r.costs]))
    this.ownerOrders = (orders.data ?? []).map(rowToOrder)
    this.lastUpdate = (orders.data ?? []).reduce((m, r) => (r.updated_at > m ? r.updated_at : m), '')
    this.setCatalog({ couriers: (couriers.data ?? []).map(rowToCourier) })
    this.rebuildProducts()
    this.publishOrders()
    this.subscribeOwner()
    this.set({ authorized: true })
  }

  private leaveOwner() {
    if (this.ownerChannel) void this.sb.removeChannel(this.ownerChannel)
    this.ownerChannel = null
    this.ownerOrders = []
    this.rows.costs = {}
    this.setCatalog({ couriers: [], inventory: [] })
    this.rebuildProducts()
    this.publishOrders()
    this.set({ authorized: false })
  }

  private subscribeOwner() {
    this.ownerChannel = this.sb.channel('pedidos')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, payload => {
        const row = payload.new as OrderRow | undefined
        if (row?.id) {
          if (row.updated_at > this.lastUpdate) this.lastUpdate = row.updated_at
          this.upsertOwnerOrder(rowToOrder(row))
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, () => {
        if (this.stockTimer) clearTimeout(this.stockTimer)
        this.stockTimer = setTimeout(() => { void this.refreshStock() }, 300)
      })
      .subscribe()
  }

  /** Respaldo del tiempo real: trae lo que cambió desde la última vez. */
  private async poll() {
    void this.loadAvailability()
    if (!this.snap.authorized) return
    let q = this.sb.from('orders').select('*').or('payment_status.eq.aprobado,payment_method.eq.contraentrega').order('updated_at').limit(500)
    if (this.lastUpdate) q = q.gt('updated_at', this.lastUpdate)
    const { data, error } = await q.returns<OrderRow[]>()
    if (error || !data) return
    for (const r of data) {
      if (r.updated_at > this.lastUpdate) this.lastUpdate = r.updated_at
      this.upsertOwnerOrder(rowToOrder(r))
    }
  }

  // ---------------------------------------------------------------- cliente
  private remember(o: Order) {
    this.lookups.set(o.code, o)
    this.publishOrders()
    return o
  }

  async placeOrder(draft: OrderDraft, method: PaymentMethod) {
    const { data, error } = await this.sb.rpc('place_order', { p: draft, p_method: method })
    if (error) fail(error)
    return this.remember(jsonToOrder(data as Order))
  }

  async settleDemoPayment(code: string, approved: boolean) {
    const { data, error } = await this.sb.rpc('demo_settle_payment', { p_code: code, p_approved: approved })
    if (error) fail(error)
    const o = this.remember(jsonToOrder(data as Order))
    void this.poll()
    void this.refreshStock()
    return o
  }

  findOrder(code: string) {
    const c = code.trim().toUpperCase()
    return this.snap.orders.find(o => o.code === c) ?? null
  }

  async loadOrder(code: string) {
    const { data, error } = await this.sb.rpc('get_order', { p_code: code })
    if (error || !data) return this.findOrder(code)
    return this.remember(jsonToOrder(data as Order))
  }

  // ------------------------------------------------------------------ panel
  async signIn(email: string, password: string) {
    const { error } = await this.sb.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw new StoreError(signInMessage(error))
    await this.enterOwner()
  }

  async signOut() {
    await this.sb.auth.signOut()
    this.leaveOwner()
  }

  /** Las fotos nuevas llegan como imagen comprimida del navegador y se suben al almacenamiento. */
  private async uploadImages(p: Product) {
    return Promise.all(p.images.map(async src => {
      if (!src.startsWith('data:')) return src
      const blob = await (await fetch(src)).blob()
      const path = `${p.id}/${uid()}.jpg`
      const { error } = await this.sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
      if (error) fail(error, 'No se pudo subir una foto. Intenta de nuevo.')
      return this.sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
    }))
  }

  async saveProduct(p: Product) {
    const images = await this.uploadImages(p)
    const product = { ...p, images }
    const row = productToRow(product)
    const { data, error } = await this.sb.from('products').upsert(row).select('*').single<ProductRow>()
    if (error) fail(error)
    const cost = costsOf(product)
    const res = await this.sb.from('product_costs').upsert(cost)
    if (res.error) fail(res.error)
    this.rows.products = [...this.rows.products.filter(x => x.id !== p.id), data!]
    this.rows.costs[p.id] = cost.costs
    this.rebuildProducts()
  }

  async deleteProduct(id: string) {
    const { error } = await this.sb.from('products').delete().eq('id', id)
    if (error) fail(error)
    const files = await this.sb.storage.from(BUCKET).list(id)
    if (files.data?.length) await this.sb.storage.from(BUCKET).remove(files.data.map(f => `${id}/${f.name}`))
    this.rows.products = this.rows.products.filter(x => x.id !== id)
    this.rebuildProducts()
  }

  async setProductActive(id: string, active: boolean) {
    const { error } = await this.sb.from('products').update({ active }).eq('id', id)
    if (error) fail(error)
    this.rows.products = this.rows.products.map(x => (x.id === id ? { ...x, active } : x))
    this.rebuildProducts()
  }

  async saveCategory(c: Category) {
    const { error } = await this.sb.from('categories').upsert(c)
    if (error) fail(error)
    this.setCatalog({ categories: [...this.snap.catalog.categories.filter(x => x.id !== c.id), c] })
  }

  async deleteCategory(id: string) {
    if (this.snap.catalog.products.some(p => p.categoryId === id))
      throw new StoreError('Esta categoría tiene productos. Muévelos a otra categoría antes de borrarla.')
    const { error } = await this.sb.from('categories').delete().eq('id', id)
    if (error) fail(error)
    this.setCatalog({ categories: this.snap.catalog.categories.filter(x => x.id !== id) })
  }

  async reorderCategories(ids: string[]) {
    const next = this.snap.catalog.categories.map(c => ({ ...c, position: ids.indexOf(c.id) + 1 }))
    this.setCatalog({ categories: next })
    const { error } = await this.sb.from('categories').upsert(next)
    if (error) fail(error)
  }

  async saveZone(z: Zone) {
    const { error } = await this.sb.from('zones').upsert(z)
    if (error) fail(error)
    this.setCatalog({ zones: [...this.snap.catalog.zones.filter(x => x.id !== z.id), z] })
  }

  async deleteZone(id: string) {
    const { error } = await this.sb.from('zones').delete().eq('id', id)
    if (error) fail(error)
    this.setCatalog({ zones: this.snap.catalog.zones.filter(x => x.id !== id) })
  }

  async saveCourier(c: Courier) {
    const { data, error } = await this.sb.from('couriers').upsert({ id: c.id, name: c.name, phone: c.phone }).select('*').single<CourierRow>()
    if (error) fail(error)
    const saved = rowToCourier(data!)
    this.setCatalog({ couriers: [...this.snap.catalog.couriers.filter(x => x.id !== c.id), saved].sort((a, b) => a.name.localeCompare(b.name)) })
  }

  // ------------------------------------------------------------------- chat
  async sendMessage(code: string, body: string) {
    const { data, error } = await this.sb.rpc('customer_send_message', { p_code: code, p_body: body })
    if (error) fail(error)
    return this.remember(jsonToOrder(data as Order))
  }

  async markSeen(code: string) {
    await this.sb.rpc('customer_seen', { p_code: code })
  }

  async loadMessages(orderId: string) {
    const { data, error } = await this.sb.from('order_messages').select('*').eq('order_id', orderId).order('id').returns<MessageRow[]>()
    if (error) fail(error)
    return (data ?? []).map(rowToMessage)
  }

  async ownerSendMessage(orderId: string, body: string) {
    const { error } = await this.sb.rpc('owner_send_message', { p_order: orderId, p_body: body })
    if (error) fail(error)
    void this.poll()
  }

  async markOwnerSeen(orderId: string) {
    const o = this.ownerOrders.find(x => x.id === orderId)
    if (!o?.ownerUnread) return
    this.upsertOwnerOrder({ ...o, ownerUnread: 0 })
    await this.sb.from('orders').update({ owner_unread: 0 }).eq('id', orderId)
  }

  // ------------------------------------------------------- entrega por pedido
  async renewDeliveryLink(orderId: string) {
    const token = (uid() + uid()).replace(/-/g, '')
    const { data, error } = await this.sb.from('orders').update({ delivery_token: token }).eq('id', orderId).select('*').returns<OrderRow[]>()
    if (error) fail(error)
    if (data?.[0]) this.upsertOwnerOrder(rowToOrder(data[0]))
  }

  async deliveryView(token: string) {
    const { data, error } = await this.sb.rpc('delivery_view', { p_token: token })
    if (error) fail(error, 'No pudimos cargar el pedido. Revisa tu conexión.')
    const d = data as DeliveryView
    return { ...jsonToOrder(d), collect: d.collect, store: d.store }
  }

  async deliveryUpdate(token: string, action: DeliveryAction, cash?: CashMethod) {
    const { data, error } = await this.sb.rpc('delivery_update', { p_token: token, p_action: action, p_cash: cash ?? null })
    if (error) fail(error)
    const d = data as DeliveryView
    return { ...jsonToOrder(d), collect: d.collect, store: d.store }
  }

  async deleteCourier(id: string) {
    const { error } = await this.sb.from('couriers').delete().eq('id', id)
    if (error) fail(error)
    this.setCatalog({ couriers: this.snap.catalog.couriers.filter(x => x.id !== id) })
    this.ownerOrders = this.ownerOrders.map(o => (o.courierId === id ? { ...o, courierId: null } : o))
    this.publishOrders()
  }

  async updateSettings(patch: Partial<Settings>) {
    const { error } = await this.sb.from('settings').update(settingsToRow(patch)).eq('id', 1)
    if (error) fail(error)
    this.setCatalog({ settings: { ...this.snap.catalog.settings, ...patch } })
  }

  /**
   * Cambia el pedido solo si nadie más lo cambió antes: si la dueña lo tiene abierto
   * en dos celulares, el segundo toque no salta un paso.
   */
  private async editOrder(id: string, fn: (o: Order) => Order) {
    const before = this.ownerOrders.find(o => o.id === id)
    if (!before) throw new StoreError('No encontramos ese pedido.')
    const after = fn(before)
    if (after === before) return
    const { data, error } = await this.sb.from('orders')
      .update({ status: after.status, history: after.history, courier_id: after.courierId })
      .eq('id', id).eq('status', before.status)
      .select('*').returns<OrderRow[]>()
    if (error) fail(error)
    if (!data?.length) {
      await this.poll()
      throw new StoreError('Este pedido ya había cambiado. Revisa su estado actual.')
    }
    this.upsertOwnerOrder(rowToOrder(data[0]))
  }

  async advanceOrder(id: string) { await this.editOrder(id, o => advance(o)) }

  async cancelOrder(id: string) {
    const o = this.ownerOrders.find(x => x.id === id)
    if (o && !canCancel(o)) throw new StoreError('Un pedido enviado ya no se puede cancelar.')
    await this.editOrder(id, x => cancel(x))
    // La base de datos devuelve las unidades al inventario al cancelar.
    void this.refreshStock()
  }

  async setInvoice(id: string, status: InvoiceStatus, number: string | null) {
    const { data, error } = await this.sb.from('orders')
      .update({ invoice_status: status, invoice_number: number?.trim() || null, invoice_at: status === 'emitida' ? new Date().toISOString() : null })
      .eq('id', id).select('*').returns<OrderRow[]>()
    if (error) fail(error)
    if (data?.[0]) this.upsertOwnerOrder(rowToOrder(data[0]))
  }

  // ------------------------------------------------------------- inventario
  async configureStock(productId: string, presentationId: string, tracked: boolean, minStock: number) {
    const { error } = await this.sb.rpc('inventory_config', { p_product: productId, p_pres: presentationId, p_tracked: tracked, p_min: Math.max(0, Math.floor(minStock)) })
    if (error) fail(error)
    await this.refreshStock()
  }

  async recordStock(productId: string, presentationId: string, kind: 'entrada' | 'ajuste', qty: number, note: string, unitCost: number | null) {
    const { error } = await this.sb.rpc('inventory_record', {
      p_product: productId, p_pres: presentationId, p_kind: kind, p_qty: qty, p_note: note.trim(), p_unit_cost: unitCost,
    })
    if (error) fail(error)
    await this.refreshStock()
  }

  async loadMovements(productId: string, presentationId: string) {
    const { data, error } = await this.sb.from('inventory_movements').select('*')
      .eq('product_id', productId).eq('presentation_id', presentationId)
      .order('id', { ascending: false }).limit(200).returns<MovementRow[]>()
    if (error) fail(error)
    return (data ?? []).map(rowToMovement)
  }

  async changePassword(password: string) {
    const { error } = await this.sb.auth.updateUser({ password })
    if (error) throw new StoreError(passwordMessage(error))
  }

  async assignCourier(id: string, courierId: string | null) {
    await this.editOrder(id, o => ({ ...o, courierId }))
  }

  async resetDemo() {
    throw new StoreError('Esto solo existe en la demostración.')
  }
}
