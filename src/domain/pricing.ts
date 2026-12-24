import { stockKey } from './inventory.ts'
import type { Billing, Catalog, OrderDraft, OrderLine, Product, Settings, Zone } from './types.ts'

export interface CartItem {
  productId: string
  presentationId: string
  qty: number
}

export const MAX_QTY = 50

/** Presentación con precio. Sin precio se muestra en la tienda, pero no se puede comprar. */
export const hasPrice = (x: { price: number }) => x.price > 0

/** Algún tamaño del producto ya tiene precio. */
export const isPriced = (p: Product) => p.presentations.some(hasPrice)

/** El menor precio entre los tamaños que ya tienen precio. 0 si ninguno lo tiene. */
export function fromPrice(p: Product) {
  const prices = p.presentations.filter(hasPrice).map(x => x.price)
  return prices.length ? Math.min(...prices) : 0
}

/** Producto que el cliente puede comprar: encendido, con categoría y con al menos una presentación. */
export function sellable(p: Product, catalog: Pick<Catalog, 'categories'>) {
  return p.active && p.presentations.length > 0 && catalog.categories.some(c => c.id === p.categoryId)
}

/**
 * Convierte el carrito en líneas con precio. Lo que ya no existe o se apagó queda en `missing`
 * para avisarle al cliente en vez de cobrarle algo que no hay.
 */
export function priceLines(items: CartItem[], catalog: Pick<Catalog, 'products' | 'categories'> & Partial<Pick<Catalog, 'soldOut'>>) {
  const soldOut = new Set(catalog.soldOut ?? [])
  const lines: OrderLine[] = []
  const missing: CartItem[] = []
  for (const it of items) {
    const product = catalog.products.find(p => p.id === it.productId)
    const pres = product?.presentations.find(x => x.id === it.presentationId)
    const qty = Math.floor(it.qty)
    if (!product || !pres || !sellable(product, catalog) || !hasPrice(pres) || qty < 1 || soldOut.has(stockKey(product.id, pres.id))) {
      missing.push(it)
      continue
    }
    lines.push({
      productId: product.id,
      presentationId: pres.id,
      name: product.name,
      presentation: pres.label,
      qty: Math.min(qty, MAX_QTY),
      unit: pres.price,
      unitCost: pres.cost,
    })
  }
  return { lines, missing }
}

export const subtotalOf = (lines: Pick<OrderLine, 'qty' | 'unit'>[]) => lines.reduce((s, l) => s + l.qty * l.unit, 0)

/** Domicilio de la zona, o gratis si el pedido llega al valor de los ajustes. */
export function deliveryFee(settings: Pick<Settings, 'freeDeliveryFrom'>, subtotal: number, zone: Pick<Zone, 'fee'>) {
  return settings.freeDeliveryFrom > 0 && subtotal >= settings.freeDeliveryFrom ? 0 : zone.fee
}

export const DOC_TYPES: { id: Billing['docType']; label: string }[] = [
  { id: 'CC', label: 'Cédula de ciudadanía' },
  { id: 'NIT', label: 'NIT' },
  { id: 'CE', label: 'Cédula de extranjería' },
  { id: 'PP', label: 'Pasaporte' },
]

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Revisa los datos de factura. Devuelve el mensaje del primer problema, o null si están bien. */
export function billingProblem(b: Billing): string | null {
  if (!DOC_TYPES.some(d => d.id === b.docType)) return 'Elige el tipo de documento para la factura.'
  if (b.docNumber.replace(/[^0-9A-Za-z-]/g, '').length < 5) return 'Escribe el número de documento para la factura.'
  if (!b.name.trim()) return 'Escribe el nombre o la razón social para la factura.'
  if (!EMAIL.test(b.email.trim())) return 'Escribe el correo donde te llega la factura.'
  return null
}

export class DraftError extends Error {}

/** Revisa el pedido y calcula los valores con los precios actuales de la tienda. */
export function quoteDraft(draft: OrderDraft, catalog: Catalog) {
  if (!catalog.settings.open) throw new DraftError('La tienda no está recibiendo pedidos en este momento.')
  const c = draft.customer
  if (!c.name.trim()) throw new DraftError('Escribe tu nombre.')
  if (c.phone.replace(/\D/g, '').length < 7) throw new DraftError('Escribe un celular válido.')
  if (!c.email.trim()) throw new DraftError('Escribe tu correo: ahí te llega el comprobante.')
  if (!EMAIL.test(c.email.trim())) throw new DraftError('Revisa tu correo.')
  const zone = catalog.zones.find(z => z.id === draft.zoneId)
  if (!zone) throw new DraftError('Elige tu zona de entrega.')
  if (!draft.address.trim()) throw new DraftError('Escribe la dirección de entrega.')
  const { lines, missing } = priceLines(draft.items, catalog)
  if (missing.length) throw new DraftError('Algún producto de tu carrito ya no está disponible. Revisa el carrito.')
  if (!lines.length) throw new DraftError('Tu carrito está vacío.')
  if (!catalog.settings.sellWithoutStock) {
    for (const l of lines) {
      const item = catalog.inventory.find(i => i.productId === l.productId && i.presentationId === l.presentationId)
      if (item?.tracked && item.stock < l.qty) {
        throw new DraftError(item.stock <= 0
          ? `${l.name} ${l.presentation} se agotó. Quítalo del carrito para continuar.`
          : `Solo quedan ${item.stock} de ${l.name} ${l.presentation}. Baja la cantidad en el carrito.`)
      }
    }
  }
  const subtotal = subtotalOf(lines)
  if (subtotal < catalog.settings.minOrder) throw new DraftError('Tu pedido no alcanza el valor mínimo.')
  let billing: Billing | null = null
  if (catalog.settings.billingEnabled && draft.billing) {
    const problem = billingProblem(draft.billing)
    if (problem) throw new DraftError(problem)
    billing = { ...draft.billing, docNumber: draft.billing.docNumber.replace(/[^0-9A-Za-z-]/g, ''), name: draft.billing.name.trim(), email: draft.billing.email.trim() }
  }
  const delivery = deliveryFee(catalog.settings, subtotal, zone)
  return { zone, lines, subtotal, delivery, total: subtotal + delivery, billing }
}

const UNITS: [string, string][] = [
  ['kilo', 'kilos'], ['libra', 'libras'], ['gramo', 'gramos'], ['unidad', 'unidades'],
  ['paquete', 'paquetes'], ['bolsa', 'bolsas'], ['caja', 'cajas'], ['bandeja', 'bandejas'],
]
const fmtAmount = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 2 })

/**
 * Cuánto lleva en total el cliente: la presentación por la cantidad.
 * "1 kilo" por 2 es "2 kilos", "2,5 kilos" por 2 es "5 kilos", "Paquete" por 3 es "3 paquetes".
 * Si la presentación no se puede sumar, queda "3 × Combo".
 */
export function amountLabel(label: string, qty: number) {
  const text = label.trim()
  if (qty === 1) return text
  const m = text.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/)
  const base = m ? Number(m[1].replace(',', '.')) : 1
  const word = (m ? m[2] : text).trim()
  const unit = UNITS.find(([one, many]) => word.toLowerCase() === one || word.toLowerCase() === many)
  const total = Math.round(base * qty * 100) / 100
  if (unit) return `${fmtAmount(total)} ${total === 1 ? unit[0] : unit[1]}`
  if (m && word) return `${fmtAmount(total)} ${word}`
  return `${qty} × ${text}`
}
