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
export function courierMessage(o: Order, link?: string) {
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
    'Ya está pagado, no hay que cobrar nada.',
    link ? `Cuando salgas y cuando entregues, márcalo aquí: ${link}` : '',
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n')
}

/** Los pedidos que el domiciliario todavía tiene que llevar, el más viejo primero. */
export const courierPending = (orders: Order[]) =>
  orders.filter(o => o.status === 'recibido' || o.status === 'preparacion' || o.status === 'enviado').sort((a, b) => a.num - b.num)

/** El paso que puede marcar el domiciliario, o un mensaje si no puede. */
export function courierStep(o: Order, action: 'salio' | 'entregado', at = new Date().toISOString(), by?: string): Order | string {
  if (action === 'salio') {
    if (o.status !== 'recibido' && o.status !== 'preparacion') return 'Este pedido ya salió.'
    return { ...o, status: 'enviado', history: [...o.history, { status: 'enviado', at, by }] }
  }
  if (o.status !== 'enviado') return 'Primero marca que saliste con el pedido.'
  return { ...o, status: 'entregado', history: [...o.history, { status: 'entregado', at, by }] }
}

export const courierLink = (token: string, origin = (globalThis as { location?: { origin: string } }).location?.origin ?? '') =>
  `${origin}/domiciliario/${token}`
