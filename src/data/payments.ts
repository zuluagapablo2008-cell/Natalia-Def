import type { Order } from '../domain/types.ts'

/**
 * Pagos con Wompi.
 *
 * Sin VITE_WOMPI_PUBLIC_KEY la tienda usa la pasarela de prueba que se ve en pantalla.
 * Con la llave, el cliente sale al checkout de Wompi y vuelve a /pedido/CODIGO?id=TRANSACCION.
 *
 * Quién confirma el pago:
 *   1. Wompi le avisa a api/wompi-evento, que revisa la firma del aviso y marca el pedido como pagado.
 *   2. Al volver del pago, la tienda llama a api/wompi-estado, que le pregunta a Wompi por esa
 *      transacción. Es un respaldo por si el aviso tarda.
 * El navegador nunca marca un pedido como pagado por su cuenta.
 */
export const WOMPI_PUBLIC_KEY = (import.meta.env.VITE_WOMPI_PUBLIC_KEY ?? '').trim()
export const paymentsAreReal = WOMPI_PUBLIC_KEY.length > 0

export async function redirectToWompi(order: Order) {
  // La firma la arma el servidor con el total guardado en la base de datos.
  const res = await fetch('/api/wompi-firma', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code: order.code }),
  })
  if (!res.ok) throw new Error('No pudimos conectar con la pasarela de pagos. Intenta de nuevo.')
  const { signature, reference, amountInCents } = (await res.json()) as { signature: string; reference: string; amountInCents: number }
  const p = new URLSearchParams({
    'public-key': WOMPI_PUBLIC_KEY,
    currency: 'COP',
    'amount-in-cents': String(amountInCents),
    reference,
    'signature:integrity': signature,
    'redirect-url': `${location.origin}/pedido/${order.code}`,
    'customer-data:full-name': order.customer.name,
    'customer-data:phone-number': order.customer.phone.replace(/\D/g, ''),
    'customer-data:email': order.customer.email,
  })
  location.href = `https://checkout.wompi.co/p/?${p}`
}

/** Al volver de Wompi: pide que se confirme el pago con esa transacción. Si falla, el aviso de Wompi lo hace igual. */
export async function checkWompiReturn(code: string, transactionId: string) {
  if (!paymentsAreReal) return
  try {
    await fetch('/api/wompi-estado', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code, id: transactionId }),
    })
  } catch { /* el aviso de Wompi confirma el pago de todas formas */ }
}
