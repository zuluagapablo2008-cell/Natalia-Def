import type {
  CashMethod, Catalog, Category, ChatMessage, Courier, DeliveryAction, DeliveryView, InvoiceStatus, Order, OrderDraft, PaymentMethod,
  Product, Settings, StockMovement, Zone,
} from '../domain/types.ts'

export interface Snapshot {
  ready: boolean
  catalog: Catalog
  /** Todos los pedidos, el más nuevo primero. */
  orders: Order[]
  /** Si la dueña inició sesión en el panel. */
  authorized: boolean
  /** Problema de conexión para mostrar en pantalla. */
  error: string | null
}

/**
 * Todo lo que la tienda y el panel le piden a los datos.
 * Hoy lo cumple LocalStore, que guarda en el navegador para la demostración.
 * En producción lo cumple un SupabaseStore con la misma forma, sin tocar las pantallas.
 */
export interface ShopStore {
  readonly backend: 'local' | 'supabase'
  subscribe(listener: () => void): () => void
  getSnapshot(): Snapshot

  // cliente
  /** Crea el pedido con pago pendiente y devuelve lo necesario para cobrarlo. */
  placeOrder(draft: OrderDraft, method: PaymentMethod): Promise<Order>
  /** Solo en la demostración: simula la respuesta de la pasarela. */
  settleDemoPayment(code: string, approved: boolean): Promise<Order>
  findOrder(code: string): Order | null
  /** Trae el pedido actualizado. En la demostración ya está en memoria. */
  loadOrder(code: string): Promise<Order | null>

  // panel
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  saveProduct(p: Product): Promise<void>
  deleteProduct(id: string): Promise<void>
  setProductActive(id: string, active: boolean): Promise<void>
  saveCategory(c: Category): Promise<void>
  deleteCategory(id: string): Promise<void>
  reorderCategories(ids: string[]): Promise<void>
  saveZone(z: Zone): Promise<void>
  deleteZone(id: string): Promise<void>
  saveCourier(c: Courier): Promise<void>
  deleteCourier(id: string): Promise<void>
  updateSettings(patch: Partial<Settings>): Promise<void>
  advanceOrder(id: string): Promise<void>
  cancelOrder(id: string): Promise<void>
  assignCourier(id: string, courierId: string | null): Promise<void>
  /** Marca la factura electrónica de un pedido como pendiente o emitida, con su número. */
  setInvoice(id: string, status: InvoiceStatus, number: string | null): Promise<void>

  // inventario
  /** Prende o apaga el control de una presentación y fija desde cuántas unidades avisa. */
  configureStock(productId: string, presentationId: string, tracked: boolean, minStock: number): Promise<void>
  /** Entrada de mercancía, que suma, o ajuste por conteo, que deja el número exacto. */
  recordStock(productId: string, presentationId: string, kind: 'entrada' | 'ajuste', qty: number, note: string, unitCost: number | null): Promise<void>
  loadMovements(productId: string, presentationId: string): Promise<StockMovement[]>

  /** Le da al pedido un enlace de entrega nuevo. El anterior deja de funcionar. */
  renewDeliveryLink(orderId: string): Promise<void>
  /** Mensajes del chat de un pedido, para la dueña. */
  loadMessages(orderId: string): Promise<ChatMessage[]>
  ownerSendMessage(orderId: string, body: string): Promise<void>
  /** La dueña leyó los mensajes del pedido. */
  markOwnerSeen(orderId: string): Promise<void>

  // cliente: chat del pedido, con su código
  sendMessage(code: string, body: string): Promise<Order>
  markSeen(code: string): Promise<void>

  // quien lleva el pedido, con el enlace de entrega
  deliveryView(token: string): Promise<DeliveryView>
  deliveryUpdate(token: string, action: DeliveryAction, cash?: CashMethod): Promise<DeliveryView>

  /** Cambia la contraseña de la dueña. */
  changePassword(password: string): Promise<void>
  /** Solo en la demostración: vuelve a los datos de ejemplo. */
  resetDemo(): Promise<void>
}

export class StoreError extends Error {}
