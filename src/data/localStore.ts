import { applyOrderStock, soldOutKeys } from '../domain/inventory.ts'
import { advance, cancel, canCancel, courierStep } from '../domain/orders.ts'
import { DraftError, quoteDraft } from '../domain/pricing.ts'
import { seedCatalog, seedOrders } from '../domain/seed.ts'
import { shortCode, uid } from '../domain/util.ts'
import type {
  Catalog, Category, Courier, CourierAction, CourierSession, InvoiceStatus, Order, OrderDraft, PaymentMethod, Product, Settings,
  StockMovement, Zone,
} from '../domain/types.ts'
import { StoreError, type ShopStore, type Snapshot } from './store.ts'

// v2: agrega inventario, facturas y ajustes nuevos. Los datos de la v1 se reemplazan por los de ejemplo.
const KEY = 'tienda:datos:v2'
const AUTH_KEY = 'tienda:sesion'
const CHANNEL = 'tienda-datos'

/** Acceso de la demostración. En producción la dueña entra con su correo y contraseña de Supabase. */
export const DEMO_LOGIN = { email: 'demo@tienda.co', password: 'demo1234' }

interface Doc {
  catalog: Catalog
  orders: Order[]
  movements: StockMovement[]
  nextNum: number
}

function freshDoc(): Doc {
  const orders = seedOrders()
  return { catalog: seedCatalog(), orders, movements: [], nextNum: 1001 + orders.length }
}

function readDoc(): Doc {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const d = JSON.parse(raw) as Doc
      const base = seedCatalog()
      return { ...d, movements: d.movements ?? [], catalog: { ...base, ...d.catalog, settings: { ...base.settings, ...d.catalog.settings } } }
    }
  } catch { /* datos dañados: se empieza de nuevo */ }
  const d = freshDoc()
  try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* sin almacenamiento, queda en memoria */ }
  return d
}

const tick = () => new Promise<void>(r => setTimeout(r, 120))
const newToken = () => (uid() + uid()).replace(/-/g, '')

/**
 * Guarda todo en el navegador. La tienda y el panel abiertos en pestañas del mismo equipo
 * se avisan entre sí, así que un pedido hecho en la tienda aparece al instante en el panel.
 */
export class LocalStore implements ShopStore {
  readonly backend = 'local' as const
  private listeners = new Set<() => void>()
  private snap: Snapshot
  private channel: BroadcastChannel | null = null
  private memory: Doc | null = null

  constructor() {
    this.snap = this.build(readDoc())
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL)
      this.channel.onmessage = () => this.reload()
    }
    window.addEventListener('storage', e => { if (e.key === KEY || e.key === AUTH_KEY) this.reload() })
  }

  private authorized() {
    try { return sessionStorage.getItem(AUTH_KEY) === '1' || localStorage.getItem(AUTH_KEY) === '1' } catch { return false }
  }

  private build(doc: Doc): Snapshot {
    return {
      ready: true,
      catalog: { ...doc.catalog, soldOut: soldOutKeys(doc.catalog.inventory, doc.catalog.settings.sellWithoutStock) },
      orders: doc.orders.slice().sort((a, b) => b.num - a.num),
      authorized: this.authorized(),
      error: null,
    }
  }

  private doc(): Doc { return this.memory ?? readDoc() }

  private reload() {
    this.snap = this.build(this.doc())
    this.listeners.forEach(l => l())
  }

  private write(mut: (d: Doc) => void) {
    const doc = this.doc()
    mut(doc)
    try {
      localStorage.setItem(KEY, JSON.stringify(doc))
      this.memory = null
    } catch {
      // Casi siempre son fotos muy pesadas: el navegador guarda unos 5 MB.
      throw new StoreError('No se pudo guardar. El espacio de la demostración se llenó, prueba con menos fotos.')
    }
    this.channel?.postMessage('cambio')
    this.reload()
  }

  subscribe(l: () => void) {
    this.listeners.add(l)
    return () => { this.listeners.delete(l) }
  }

  getSnapshot() { return this.snap }

  // ---------------------------------------------------------------- cliente

  async placeOrder(draft: OrderDraft, method: PaymentMethod) {
    await tick()
    let order: Order | null = null
    try {
      this.write(d => {
        const q = quoteDraft(draft, d.catalog)
        const num = d.nextNum++
        const code = shortCode()
        order = {
          id: uid(),
          num,
          code,
          createdAt: new Date().toISOString(),
          customer: { name: draft.customer.name.trim(), phone: draft.customer.phone.trim(), email: draft.customer.email.trim() },
          zoneId: q.zone.id,
          zoneName: q.zone.name,
          address: draft.address.trim(),
          notes: draft.notes.trim(),
          lines: q.lines,
          subtotal: q.subtotal,
          delivery: q.delivery,
          total: q.total,
          payment: { method, status: 'pendiente', reference: `${code}-${num}` },
          status: 'recibido',
          courierId: null,
          history: [],
          billing: q.billing,
          invoice: { status: q.billing ? 'pendiente' : 'no_aplica', number: null, at: null },
          stockApplied: false,
        }
        d.orders.push(order)
      })
    } catch (e) {
      if (e instanceof DraftError) throw new StoreError(e.message)
      throw e
    }
    return order!
  }

  async settleDemoPayment(code: string, approved: boolean) {
    await tick()
    let out: Order | null = null
    this.write(d => {
      const i = d.orders.findIndex(o => o.code === code)
      if (i < 0) throw new StoreError('No encontramos ese pedido.')
      const o = d.orders[i]
      if (o.payment.status === 'aprobado') { out = o; return }
      const at = new Date().toISOString()
      if (approved) {
        // Igual que en la base de datos: el inventario se descuenta cuando se aprueba el pago.
        this.addMoves(d, applyOrderStock(d.catalog.inventory, o, -1, at))
        out = d.orders[i] = { ...o, createdAt: at, payment: { ...o.payment, status: 'aprobado', paidAt: at }, history: [{ status: 'recibido', at }], stockApplied: true }
      } else {
        out = d.orders[i] = { ...o, payment: { ...o.payment, status: 'rechazado' } }
      }
    })
    return out!
  }

  findOrder(code: string) {
    const c = code.trim().toUpperCase()
    return this.snap.orders.find(o => o.code === c) ?? null
  }

  async loadOrder(code: string) { return this.findOrder(code) }

  // ------------------------------------------------------------------ panel

  async signIn(email: string, password: string) {
    await tick()
    if (email.trim().toLowerCase() !== DEMO_LOGIN.email || password !== DEMO_LOGIN.password)
      throw new StoreError('Correo o contraseña incorrectos.')
    try { localStorage.setItem(AUTH_KEY, '1') } catch { sessionStorage.setItem(AUTH_KEY, '1') }
    this.reload()
  }

  async signOut() {
    try { localStorage.removeItem(AUTH_KEY); sessionStorage.removeItem(AUTH_KEY) } catch { /* nada */ }
    this.reload()
  }

  private addMoves(d: Doc, moves: Omit<StockMovement, 'id'>[]) {
    d.movements.push(...moves.map(m => ({ ...m, id: uid() })))
    if (d.movements.length > 2000) d.movements = d.movements.slice(-2000)
  }

  private upsert<T extends { id: string }>(list: T[], item: T) {
    const i = list.findIndex(x => x.id === item.id)
    if (i < 0) list.push(item)
    else list[i] = item
  }

  async saveProduct(p: Product) { this.write(d => this.upsert(d.catalog.products, p)) }

  async deleteProduct(id: string) {
    this.write(d => { d.catalog.products = d.catalog.products.filter(p => p.id !== id) })
  }

  async setProductActive(id: string, active: boolean) {
    this.write(d => { const p = d.catalog.products.find(x => x.id === id); if (p) p.active = active })
  }

  async saveCategory(c: Category) { this.write(d => this.upsert(d.catalog.categories, c)) }

  async deleteCategory(id: string) {
    this.write(d => {
      if (d.catalog.products.some(p => p.categoryId === id))
        throw new StoreError('Esta categoría tiene productos. Muévelos a otra categoría antes de borrarla.')
      d.catalog.categories = d.catalog.categories.filter(c => c.id !== id)
    })
  }

  async reorderCategories(ids: string[]) {
    this.write(d => { d.catalog.categories.forEach(c => { c.position = ids.indexOf(c.id) + 1 }) })
  }

  async saveZone(z: Zone) { this.write(d => this.upsert(d.catalog.zones, z)) }
  async deleteZone(id: string) { this.write(d => { d.catalog.zones = d.catalog.zones.filter(z => z.id !== id) }) }
  async saveCourier(c: Courier) { this.write(d => this.upsert(d.catalog.couriers, { ...c, token: c.token ?? newToken() })) }

  async renewCourierLink(id: string) {
    this.write(d => { const c = d.catalog.couriers.find(x => x.id === id); if (c) c.token = newToken() })
  }

  async courierSession(token: string): Promise<CourierSession> {
    await tick()
    const d = this.doc()
    const c = d.catalog.couriers.find(x => x.token === token)
    if (!c) throw new StoreError('Este enlace ya no sirve. Pídele uno nuevo a la tienda.')
    const since = Date.now() - 18 * 3600_000
    const orders = d.orders.filter(o => o.courierId === c.id && o.payment.status === 'aprobado' &&
      (o.status !== 'entregado' && o.status !== 'cancelado' || (o.status === 'entregado' && new Date(o.history.at(-1)?.at ?? o.createdAt).getTime() > since)))
    const s = d.catalog.settings
    return { courier: { id: c.id, name: c.name }, store: { name: s.storeName, whatsapp: s.whatsapp, city: s.city },
      orders: orders.map(o => ({ ...o, lines: o.lines.map(l => ({ ...l, unitCost: 0 })), courierId: null })) }
  }

  async courierUpdate(token: string, orderId: string, action: CourierAction) {
    await tick()
    let out: Order | null = null
    this.write(d => {
      const c = d.catalog.couriers.find(x => x.token === token)
      if (!c) throw new StoreError('Este enlace ya no sirve. Pídele uno nuevo a la tienda.')
      const i = d.orders.findIndex(o => o.id === orderId && o.courierId === c.id && o.payment.status === 'aprobado')
      if (i < 0) throw new StoreError('Este pedido ya no está asignado a ti.')
      const next = courierStep(d.orders[i], action, new Date().toISOString(), c.name)
      if (typeof next === 'string') throw new StoreError(next)
      out = d.orders[i] = next
    })
    return out!
  }
  async deleteCourier(id: string) {
    this.write(d => { d.catalog.couriers = d.catalog.couriers.filter(c => c.id !== id) })
  }

  async updateSettings(patch: Partial<Settings>) {
    this.write(d => { d.catalog.settings = { ...d.catalog.settings, ...patch } })
  }

  private editOrder(id: string, fn: (o: Order) => Order) {
    this.write(d => {
      const i = d.orders.findIndex(o => o.id === id)
      if (i >= 0) d.orders[i] = fn(d.orders[i])
    })
  }

  async advanceOrder(id: string) { this.editOrder(id, o => advance(o)) }

  async cancelOrder(id: string) {
    const o = this.snap.orders.find(x => x.id === id)
    if (o && !canCancel(o)) throw new StoreError('Un pedido enviado ya no se puede cancelar.')
    this.write(d => {
      const i = d.orders.findIndex(x => x.id === id)
      if (i < 0) return
      const before = d.orders[i]
      const after = cancel(before)
      if (after === before) return
      if (before.stockApplied) this.addMoves(d, applyOrderStock(d.catalog.inventory, before, 1))
      d.orders[i] = { ...after, stockApplied: false }
    })
  }

  async assignCourier(id: string, courierId: string | null) { this.editOrder(id, o => ({ ...o, courierId })) }

  async setInvoice(id: string, status: InvoiceStatus, number: string | null) {
    this.editOrder(id, o => ({ ...o, invoice: { status, number: number?.trim() || null, at: status === 'emitida' ? new Date().toISOString() : null } }))
  }

  // ------------------------------------------------------------- inventario

  async configureStock(productId: string, presentationId: string, tracked: boolean, minStock: number) {
    this.write(d => {
      const item = d.catalog.inventory.find(i => i.productId === productId && i.presentationId === presentationId)
      if (item) Object.assign(item, { tracked, minStock: Math.max(0, Math.floor(minStock)) })
      else d.catalog.inventory.push({ productId, presentationId, tracked, stock: 0, minStock: Math.max(0, Math.floor(minStock)) })
    })
  }

  async recordStock(productId: string, presentationId: string, kind: 'entrada' | 'ajuste', qty: number, note: string, unitCost: number | null) {
    if (!Number.isInteger(qty) || qty < 0 || (kind === 'entrada' && qty === 0)) throw new StoreError('Revisa la cantidad.')
    this.write(d => {
      let item = d.catalog.inventory.find(i => i.productId === productId && i.presentationId === presentationId)
      if (!item) {
        item = { productId, presentationId, tracked: true, stock: 0, minStock: d.catalog.settings.lowStockDefault }
        d.catalog.inventory.push(item)
      }
      item.tracked = true
      const change = kind === 'entrada' ? qty : qty - item.stock
      item.stock += change
      this.addMoves(d, [{ productId, presentationId, change, stockAfter: item.stock, kind, note: note.trim().slice(0, 200),
        unitCost, orderNum: null, createdAt: new Date().toISOString() }])
    })
  }

  async loadMovements(productId: string, presentationId: string) {
    return this.doc().movements.filter(m => m.productId === productId && m.presentationId === presentationId).reverse()
  }

  async changePassword() {
    throw new StoreError('En la demostración la contraseña no se puede cambiar.')
  }

  async resetDemo() {
    this.memory = null
    try { localStorage.removeItem(KEY) } catch { /* nada */ }
    this.write(() => {})
  }
}
