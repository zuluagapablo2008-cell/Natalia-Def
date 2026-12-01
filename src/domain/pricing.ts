import type { Catalog, OrderDraft, OrderLine, Product } from './types.ts'

export interface CartItem {
  productId: string
  presentationId: string
  qty: number
}

export const MAX_QTY = 50

export const fromPrice = (p: Product) => Math.min(...p.presentations.map(x => x.price))

/** Producto que el cliente puede comprar: encendido, con categoría y con al menos una presentación. */
export function sellable(p: Product, catalog: Pick<Catalog, 'categories'>) {
  return p.active && p.presentations.length > 0 && catalog.categories.some(c => c.id === p.categoryId)
}

/**
 * Convierte el carrito en líneas con precio. Lo que ya no existe o se apagó queda en `missing`
 * para avisarle al cliente en vez de cobrarle algo que no hay.
 */
export function priceLines(items: CartItem[], catalog: Pick<Catalog, 'products' | 'categories'>) {
  const lines: OrderLine[] = []
  const missing: CartItem[] = []
  for (const it of items) {
    const product = catalog.products.find(p => p.id === it.productId)
    const pres = product?.presentations.find(x => x.id === it.presentationId)
    const qty = Math.floor(it.qty)
    if (!product || !pres || !sellable(product, catalog) || qty < 1) {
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

export class DraftError extends Error {}

/** Revisa el pedido y calcula los valores con los precios actuales de la tienda. */
export function quoteDraft(draft: OrderDraft, catalog: Catalog) {
  if (!catalog.settings.open) throw new DraftError('La tienda no está recibiendo pedidos en este momento.')
  const c = draft.customer
  if (!c.name.trim()) throw new DraftError('Escribe tu nombre.')
  if (c.phone.replace(/\D/g, '').length < 7) throw new DraftError('Escribe un celular válido.')
  if (c.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) throw new DraftError('Revisa tu correo.')
  const zone = catalog.zones.find(z => z.id === draft.zoneId)
  if (!zone) throw new DraftError('Elige tu zona de entrega.')
  if (!draft.address.trim()) throw new DraftError('Escribe la dirección de entrega.')
  const { lines, missing } = priceLines(draft.items, catalog)
  if (missing.length) throw new DraftError('Algún producto de tu carrito ya no está disponible. Revisa el carrito.')
  if (!lines.length) throw new DraftError('Tu carrito está vacío.')
  const subtotal = subtotalOf(lines)
  if (subtotal < catalog.settings.minOrder) throw new DraftError('Tu pedido no alcanza el valor mínimo.')
  return { zone, lines, subtotal, delivery: zone.fee, total: subtotal + zone.fee }
}
