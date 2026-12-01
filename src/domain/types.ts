/** Una forma de vender el producto, por ejemplo 500 g o 1 kg, con su precio y su costo. */
export interface Presentation {
  id: string
  label: string
  /** Precio de venta en pesos. */
  price: number
  /** Lo que le cuesta a la tienda, para calcular la ganancia. */
  cost: number
}

export interface Category {
  id: string
  name: string
  slug: string
  /** Orden en que aparece en la tienda. */
  position: number
}

export interface Product {
  id: string
  name: string
  slug: string
  categoryId: string
  description: string
  /** Fotos: URL o imagen subida desde el panel. La primera es la portada. */
  images: string[]
  presentations: Presentation[]
  /** Apagado no aparece en la tienda, pero no se borra. */
  active: boolean
  /** Aparece en la portada. */
  featured: boolean
  createdAt: string
}

export interface Zone {
  id: string
  name: string
  /** Valor del domicilio en pesos. */
  fee: number
}

export interface Courier {
  id: string
  name: string
  phone: string
}

export interface Settings {
  /** Si está cerrada, la tienda se puede ver pero no recibe pedidos. */
  open: boolean
  /** Mensaje de la barra superior de la tienda. Vacío no se muestra. */
  notice: string
  /** Horario de entregas que ve el cliente. */
  hours: string
  /** Pedido mínimo en pesos. 0 es sin mínimo. */
  minOrder: number
  /** WhatsApp que recibe avisos y donde escriben los clientes. */
  whatsapp: string
  /** Pagos de prueba activos: se aprueban sin cobrar. Se apaga al conectar Wompi. */
  demoPayments?: boolean
}

export type OrderStatus = 'recibido' | 'preparacion' | 'enviado' | 'entregado' | 'cancelado'
export type PaymentStatus = 'pendiente' | 'aprobado' | 'rechazado'
export type PaymentMethod = 'tarjeta' | 'pse' | 'nequi' | 'wompi'

export interface OrderLine {
  productId: string
  presentationId: string
  name: string
  presentation: string
  qty: number
  /** Precio unitario al momento de la compra. */
  unit: number
  /** Costo unitario al momento de la compra. */
  unitCost: number
}

export interface Customer {
  name: string
  phone: string
  email: string
}

export interface StatusEvent {
  status: OrderStatus
  at: string
}

export interface Order {
  id: string
  /** Número consecutivo que ve el negocio, por ejemplo 1001. */
  num: number
  /** Código corto que ve el cliente para seguir su pedido. */
  code: string
  createdAt: string
  customer: Customer
  zoneId: string
  zoneName: string
  address: string
  notes: string
  lines: OrderLine[]
  subtotal: number
  delivery: number
  total: number
  payment: { method: PaymentMethod; status: PaymentStatus; reference: string; paidAt?: string }
  status: OrderStatus
  courierId: string | null
  history: StatusEvent[]
}

/** Lo que el cliente manda al pagar. Precios y totales los calcula la tienda, no el navegador. */
export interface OrderDraft {
  customer: Customer
  zoneId: string
  address: string
  notes: string
  items: { productId: string; presentationId: string; qty: number }[]
}

export interface Catalog {
  categories: Category[]
  products: Product[]
  zones: Zone[]
  couriers: Courier[]
  settings: Settings
}
