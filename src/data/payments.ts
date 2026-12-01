import type { Order } from '../domain/types.ts'

/**
 * Pagos con Wompi.
 *
 * Sin VITE_WOMPI_PUBLIC_KEY la tienda usa la pasarela de prueba que se ve en pantalla,
 * así se puede mostrar el recorrido completo sin cobrar.
 *
 * Con la llave, el cliente sale al checkout de Wompi y vuelve a /pedido/CODIGO.
 * La firma de integridad la calcula api/wompi-firma.ts en el servidor, porque usa un secreto.
 * Para que el pedido quede pagado de forma confiable hace falta además el webhook de Wompi
 * contra la base de datos, que se conecta en la fase de Supabase.
 */
export const WOMPI_PUBLIC_KEY = (import.meta.env.VITE_WOMPI_PUBLIC_KEY ?? '').trim()
export const paymentsAreReal = WOMPI_PUBLIC_KEY.length > 0

export async function redirectToWompi(order: Order) {
  const amountInCents = order.total * 100
  const res = await fetch('/api/wompi-firma', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ reference: order.payment.reference, amountInCents, currency: 'COP' }),
  })
  if (!res.ok) throw new Error('No pudimos conectar con la pasarela de pagos. Intenta de nuevo.')
  const { signature } = (await res.json()) as { signature: string }
  const p = new URLSearchParams({
    'public-key': WOMPI_PUBLIC_KEY,
    currency: 'COP',
    'amount-in-cents': String(amountInCents),
    reference: order.payment.reference,
    'signature:integrity': signature,
    'redirect-url': `${location.origin}/pedido/${order.code}`,
    'customer-data:full-name': order.customer.name,
    'customer-data:phone-number': order.customer.phone.replace(/\D/g, ''),
  })
  if (order.customer.email) p.set('customer-data:email', order.customer.email)
  location.href = `https://checkout.wompi.co/p/?${p}`
}
