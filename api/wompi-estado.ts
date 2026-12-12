/**
 * Función de Vercel: confirmación al volver del pago.
 * Wompi devuelve al cliente a /pedido/CODIGO?id=TRANSACCION. La tienda llama aquí con ese id,
 * esta función le pregunta a Wompi cómo quedó la transacción y lo registra. Es el respaldo
 * por si el aviso de eventos tarda en llegar.
 * Variables en Vercel: VITE_WOMPI_PUBLIC_KEY, NOTIFY_SECRET, VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY.
 */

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

/** Las llaves de prueba consultan el ambiente de pruebas de Wompi. */
export const wompiApi = (publicKey: string) =>
  publicKey.startsWith('pub_test_') ? 'https://sandbox.wompi.co/v1' : 'https://production.wompi.co/v1'

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 })
    const publicKey = (process.env.VITE_WOMPI_PUBLIC_KEY ?? '').trim()
    const notify = process.env.NOTIFY_SECRET
    if (!publicKey || !notify) return Response.json({ error: 'Falta configurar Wompi' }, { status: 500 })

    let code = '', id = ''
    try {
      const b = (await req.json()) as { code?: unknown; id?: unknown }
      code = String(b.code ?? '').trim().toUpperCase()
      id = String(b.id ?? '').trim()
    } catch { /* cuerpo inválido */ }
    if (!/^[A-Z0-9]{4,12}$/.test(code) || !/^[\w-]{4,80}$/.test(id)) return Response.json({ error: 'Datos inválidos' }, { status: 400 })

    const res = await fetch(`${wompiApi(publicKey)}/transactions/${encodeURIComponent(id)}`)
    if (!res.ok) return Response.json({ error: 'Wompi no encontró la transacción' }, { status: 404 })
    const t = ((await res.json()) as { data?: { id?: string; status?: string; reference?: string; amount_in_cents?: number } }).data
    // La transacción tiene que ser de este pedido: la referencia es CODIGO-NUMERO.
    if (!t?.reference?.startsWith(`${code}-`) || !t.status) return Response.json({ error: 'La transacción no es de este pedido' }, { status: 400 })

    const r = await rpc('payment_update', {
      p_secret: notify, p_reference: t.reference, p_status: t.status, p_tx: t.id ?? id, p_amount_cents: t.amount_in_cents ?? 0,
    })
    if (!r.ok) return Response.json({ error: (r.body as { message?: string } | null)?.message ?? 'No se pudo registrar' }, { status: 502 })
    return Response.json({ ok: true, status: t.status, result: r.body })
  },
}
