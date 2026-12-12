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
  /** Clave de su enlace privado. Solo la ve la dueña. */
  token?: string
}

/** Lo que marca quien lleva el pedido. */
export type DeliveryAction = 'salio' | 'entregado'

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

  // Datos de la tienda que ve el cliente
  storeName: string
  tagline: string
  heroTitle: string
  heroText: string
  /** Producto de la foto grande de la portada. Vacío usa el primer destacado. */
  heroProductId: string | null
  /** Mensaje que ve el cliente cuando la tienda está cerrada. */
  closedMessage: string
  city: string
  address: string
  email: string
  instagram: string
  facebook: string
  tiktok: string

  // Pedidos
  /** Domicilio gratis cuando el pedido llega a este valor. 0 es nunca. */
  freeDeliveryFrom: number

  // Inventario
  /** Unidades desde las que avisa que algo se está acabando, para productos nuevos. */
  lowStockDefault: number
  /** Si está prendido, se puede vender aunque el inventario diga cero. */
  sellWithoutStock: boolean

  /** Políticas de envío, cambios y devoluciones. Vacío no se muestra. */
  policies: string
  /** Pedirle al cliente sus datos para la factura electrónica. */
  billingEnabled: boolean
  /** Ofrecer pago contra entrega, en efectivo o transferencia al domiciliario. */
  codEnabled: boolean
}

/** Existencias de una presentación. */
export interface StockItem {
  productId: string
  presentationId: string
  /** Apagado: no se lleva la cuenta y siempre está disponible. */
  tracked: boolean
  stock: number
  /** Desde cuántas unidades avisa que se está acabando. */
  minStock: number
}

export type MovementKind = 'venta' | 'devolucion' | 'entrada' | 'ajuste'

export interface StockMovement {
  id: string
  productId: string
  presentationId: string
  /** Positivo entra, negativo sale. */
  change: number
  stockAfter: number
  kind: MovementKind
  note: string
  unitCost: number | null
  orderNum: number | null
  createdAt: string
}

export type DocType = 'CC' | 'NIT' | 'CE' | 'PP'

/** Datos para la factura electrónica que pide el cliente. */
export interface Billing {
  docType: DocType
  docNumber: string
  name: string
  email: string
}

export type InvoiceStatus = 'no_aplica' | 'pendiente' | 'emitida'

export interface Invoice {
  status: InvoiceStatus
  number: string | null
  at: string | null
}

export type OrderStatus = 'recibido' | 'preparacion' | 'enviado' | 'entregado' | 'cancelado'
export type PaymentStatus = 'pendiente' | 'aprobado' | 'rechazado'
/** Hoy solo se ofrecen wompi y contraentrega. tarjeta, pse y nequi quedan por los pedidos viejos. */
export type PaymentMethod = 'tarjeta' | 'pse' | 'nequi' | 'wompi' | 'contraentrega'
export type CashMethod = 'efectivo' | 'transferencia'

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
  /** Quién lo marcó, cuando fue un domiciliario. */
  by?: string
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
  payment: { method: PaymentMethod; status: PaymentStatus; reference: string; paidAt?: string; cashMethod?: CashMethod | null }
  status: OrderStatus
  courierId: string | null
  history: StatusEvent[]
  billing: Billing | null
  invoice: Invoice
  /** Ya se descontó del inventario. */
  stockApplied?: boolean
  /** Clave del enlace para el domiciliario. Solo la ve la dueña. */
  deliveryToken?: string
  /** Mensajes del cliente que la tienda no ha leído. */
  ownerUnread?: number
  /** Respuestas de la tienda que el cliente no ha leído. */
  customerUnread?: number
  /** Chat del pedido, cuando se cargó. */
  messages?: ChatMessage[]
}

export interface ChatMessage {
  id: string
  sender: 'cliente' | 'tienda'
  body: string
  at: string
}

/** Lo que ve quien abre el enlace de entrega de un pedido. */
export type DeliveryView = Order & {
  /** Lo que tiene que cobrar al entregar. 0 si ya está pagado. */
  collect: number
  store: { name: string; whatsapp: string; city: string }
}

/** Lo que el cliente manda al pagar. Precios y totales los calcula la tienda, no el navegador. */
export interface OrderDraft {
  customer: Customer
  zoneId: string
  address: string
  notes: string
  items: { productId: string; presentationId: string; qty: number }[]
  /** Solo si el cliente pidió factura electrónica. */
  billing?: Billing | null
}

export interface Catalog {
  categories: Category[]
  products: Product[]
  zones: Zone[]
  couriers: Courier[]
  settings: Settings
  /** Existencias. Solo la dueña las ve completas. */
  inventory: StockItem[]
  /** Presentaciones agotadas, como "productId:presentationId". Es lo que la tienda sabe del inventario. */
  soldOut: string[]
}
