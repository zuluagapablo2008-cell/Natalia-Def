import { createHash } from 'node:crypto'

/**
 * Función de Vercel: firma de integridad de Wompi para un pedido.
 * Recibe solo el código del pedido. El total y la referencia salen de la base de datos,
 * así nadie puede pagar menos cambiando el precio en el navegador.
 * Variables en Vercel: WOMPI_INTEGRITY_SECRET, NOTIFY_SECRET, VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY.
 */

/** Llama una función de la base de datos con la llave pública de Supabase. */
async function rpc(fn: string, args: Record<string, unknown>) {
  const url = (process.env.VITE_SUPABASE_URL ?? '').trim()
  const key = (process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_ANON_KEY ?? '').trim()
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  })
  const body = await res.json().catch(() => null)
  return { ok: res.ok, body }
}

export const integritySignature = (reference: string, amountInCents: number, currency: string, secret: string) =>
  createHash('sha256').update(`${reference}${amountInCents}${currency}${secret}`).digest('hex')

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 })
    const integrity = process.env.WOMPI_INTEGRITY_SECRET
    const notify = process.env.NOTIFY_SECRET
    if (!integrity || !notify) return Response.json({ error: 'Faltan WOMPI_INTEGRITY_SECRET o NOTIFY_SECRET' }, { status: 500 })

    let code = ''
    try { code = String(((await req.json()) as { code?: unknown }).code ?? '').trim().toUpperCase() } catch { /* cuerpo inválido */ }
    if (!/^[A-Z0-9]{4,12}$/.test(code)) return Response.json({ error: 'Código inválido' }, { status: 400 })

    const info = await rpc('payment_info', { p_secret: notify, p_code: code })
    if (!info.ok || !info.body) return Response.json({ error: 'No encontramos el pedido' }, { status: 404 })
    const { reference, amountInCents, status, method } = info.body as { reference: string; amountInCents: number; status: string; method: string }
    if (status !== 'pendiente' || method === 'contraentrega') return Response.json({ error: 'Este pedido no tiene un pago pendiente' }, { status: 409 })

    return Response.json({ signature: integritySignature(reference, amountInCents, 'COP', integrity), reference, amountInCents })
  },
}
