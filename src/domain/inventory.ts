import type { Catalog, MovementKind, Order, StockItem, StockMovement } from './types.ts'

export const stockKey = (productId: string, presentationId: string) => `${productId}:${presentationId}`

export type StockLevel = 'sin_control' | 'agotado' | 'bajo' | 'ok'

export const LEVEL_LABEL: Record<StockLevel, string> = {
  sin_control: 'Sin controlar',
  agotado: 'Agotado',
  bajo: 'Por acabarse',
  ok: 'Disponible',
}

export const KIND_LABEL: Record<MovementKind, string> = {
  venta: 'Venta',
  devolucion: 'Devolución',
  entrada: 'Entrada',
  ajuste: 'Ajuste por conteo',
}

export function levelOf(item: StockItem | undefined): StockLevel {
  if (!item || !item.tracked) return 'sin_control'
  if (item.stock <= 0) return 'agotado'
  if (item.stock <= item.minStock) return 'bajo'
  return 'ok'
}

/** Presentaciones que la tienda debe mostrar como agotadas. */
export function soldOutKeys(inventory: StockItem[], sellWithoutStock: boolean) {
  if (sellWithoutStock) return []
  return inventory.filter(i => i.tracked && i.stock <= 0).map(i => stockKey(i.productId, i.presentationId))
}

export const isSoldOut = (catalog: Pick<Catalog, 'soldOut'>, productId: string, presentationId: string) =>
  catalog.soldOut.includes(stockKey(productId, presentationId))

/** Una fila por presentación de cada producto, con su inventario si lo tiene. */
export function stockRows(catalog: Pick<Catalog, 'products' | 'inventory'>) {
  const byKey = new Map(catalog.inventory.map(i => [stockKey(i.productId, i.presentationId), i]))
  return catalog.products.flatMap(p => p.presentations.map(pres => {
    const item = byKey.get(stockKey(p.id, pres.id))
    return { product: p, presentation: pres, item, level: levelOf(item) }
  }))
}

/** Cuánto comprar para quedar con el doble del mínimo. */
export const suggestedPurchase = (item: StockItem) => Math.max(item.minStock * 2 - item.stock, 1)

/** Valor del inventario al costo de cada presentación. */
export function stockValue(catalog: Pick<Catalog, 'products' | 'inventory'>) {
  return stockRows(catalog).reduce((s, r) => s + (r.item?.tracked ? Math.max(r.item.stock, 0) * r.presentation.cost : 0), 0)
}

/**
 * Descuenta o devuelve las unidades de un pedido. Lo usa la demostración.
 * En Supabase lo mismo lo hace la base de datos al aprobarse el pago o cancelarse el pedido.
 */
export function applyOrderStock(inventory: StockItem[], o: Order, sign: -1 | 1, at = new Date().toISOString()) {
  const moves: Omit<StockMovement, 'id'>[] = []
  for (const l of o.lines) {
    const item = inventory.find(i => i.productId === l.productId && i.presentationId === l.presentationId)
    if (!item || !item.tracked) continue
    item.stock += sign * l.qty
    moves.push({
      productId: l.productId, presentationId: l.presentationId, change: sign * l.qty, stockAfter: item.stock,
      kind: sign < 0 ? 'venta' : 'devolucion', note: sign < 0 ? `Pedido #${o.num}` : `Pedido #${o.num} cancelado`,
      unitCost: null, orderNum: o.num, createdAt: at,
    })
  }
  return moves
}
