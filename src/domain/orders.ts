import type { Order, OrderStatus } from './types.ts'

/** El camino normal de un pedido. Cancelado queda por fuera. */
export const FLOW: OrderStatus[] = ['recibido', 'preparacion', 'enviado', 'entregado']

export const STATUS_LABEL: Record<OrderStatus, string> = {
  recibido: 'Recibido',
  preparacion: 'En preparación',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

/** Lo que ve el cliente en cada paso. */
export const STATUS_NOTE: Record<OrderStatus, string> = {
  recibido: 'Recibimos tu pedido y tu pago.',
  preparacion: 'Estamos alistando y empacando tus productos.',
  enviado: 'Tu pedido va en camino.',
  entregado: 'Pedido entregado. ¡Buen provecho!',
  cancelado: 'Este pedido fue cancelado. Si tienes dudas escríbenos.',
}

/** Texto del botón para pasar al siguiente paso. */
export const NEXT_ACTION: Partial<Record<OrderStatus, string>> = {
  recibido: 'Empezar a preparar',
  preparacion: 'Marcar como enviado',
  enviado: 'Marcar como entregado',
}

export function nextStatus(s: OrderStatus): OrderStatus | null {
  const i = FLOW.indexOf(s)
  return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null
}

export const isOpen = (o: Order) => o.status !== 'entregado' && o.status !== 'cancelado'

/** Solo los pedidos pagados son ventas y llegan al tablero del negocio. */
export const isPaid = (o: Order) => o.payment.status === 'aprobado'

export const canCancel = (o: Order) => o.status === 'recibido' || o.status === 'preparacion'

export function advance(o: Order, at = new Date().toISOString()): Order {
  const next = nextStatus(o.status)
  if (!next) return o
  return { ...o, status: next, history: [...o.history, { status: next, at }] }
}

export function cancel(o: Order, at = new Date().toISOString()): Order {
  if (!canCancel(o)) return o
  return { ...o, status: 'cancelado', history: [...o.history, { status: 'cancelado', at }] }
}

/** Mensaje de WhatsApp para el domiciliario con lo que necesita para entregar. */
export function deliveryMessage(o: Order, link?: string) {
  const items = o.lines.map(l => `• ${l.qty} x ${l.name} ${l.presentation}`).join('\n')
  return [
    `Pedido #${o.num}`,
    `Cliente: ${o.customer.name}`,
    `Celular: ${o.customer.phone}`,
    `Zona: ${o.zoneName}`,
    `Dirección: ${o.address}`,
    o.notes ? `Indicaciones: ${o.notes}` : '',
    '',
    items,
    '',
    toCollect(o) > 0 ? `COBRAR AL ENTREGAR: $${toCollect(o).toLocaleString('es-CO')} en efectivo o transferencia` : 'Ya está pagado, no hay que cobrar nada.',
    link ? `Abre este enlace para ver el pedido y marcar cuando salgas y cuando entregues: ${link}` : '',
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n')
}

/** Pedido que ya le llegó a la tienda: pagado en línea, o contra entrega. */
export const isConfirmed = (o: Order) => o.payment.status === 'aprobado' || o.payment.method === 'contraentrega'

export const isCod = (o: Order) => o.payment.method === 'contraentrega'

/** Lo que hay que cobrar al entregar. 0 si ya está pagado. */
export const toCollect = (o: Order) => (isCod(o) && o.payment.status !== 'aprobado' ? o.total : 0)

export const METHOD_LABEL: Record<Order['payment']['method'], string> = {
  wompi: 'Wompi', contraentrega: 'Contra entrega', tarjeta: 'Tarjeta', pse: 'PSE', nequi: 'Nequi',
}

/** Cómo se pagó, en palabras. */
export function paymentLabel(o: Order) {
  if (isCod(o)) {
    if (o.payment.status !== 'aprobado') return 'Contra entrega, pendiente de cobro'
    return `Contra entrega, cobrado en ${o.payment.cashMethod === 'transferencia' ? 'transferencia' : 'efectivo'}`
  }
  return `Pagado con ${METHOD_LABEL[o.payment.method]}`
}

/** El paso que marca quien lleva el pedido, o un mensaje si no puede. */
export function deliveryStep(o: Order, action: 'salio' | 'entregado', cash?: 'efectivo' | 'transferencia', at = new Date().toISOString()): Order | string {
  if (o.status === 'cancelado') return 'Este pedido fue cancelado. No lo entregues.'
  if (action === 'salio') {
    if (o.status !== 'recibido' && o.status !== 'preparacion') return 'Este pedido ya salió.'
    return { ...o, status: 'enviado', history: [...o.history, { status: 'enviado', at, by: 'Domiciliario' }] }
  }
  if (o.status !== 'enviado') return 'Primero marca que saliste con el pedido.'
  const cod = toCollect(o) > 0
  if (cod && !cash) return 'Marca si te pagaron en efectivo o por transferencia.'
  return {
    ...o, status: 'entregado', history: [...o.history, { status: 'entregado', at, by: 'Domiciliario' }],
    payment: cod ? { ...o.payment, status: 'aprobado', paidAt: at, cashMethod: cash } : o.payment,
  }
}

export const deliveryLink = (token: string, origin = (globalThis as { location?: { origin: string } }).location?.origin ?? '') =>
  `${origin}/entrega/${token}`
