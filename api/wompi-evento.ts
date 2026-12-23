import { createHash, timingSafeEqual } from 'node:crypto'

/**
 * Función de Vercel: aviso de eventos de Wompi.
 * Esta dirección se pega en el panel de Wompi, en Desarrolladores, como URL de eventos:
 *   https://TU-TIENDA/api/wompi-evento
 * Wompi avisa cada vez que una transacción cambia. Se revisa que el aviso de verdad venga de Wompi
 * con el secreto de eventos, y se marca el pedido como pagado o rechazado.
 * Variables en Vercel: WOMPI_EVENTS_SECRET, NOTIFY_SECRET, VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY.
 */

/** Compara dos secretos sin dar pistas por el tiempo que tarda la comparación. */
function sameSecret(a: string, b: string) {
  const x = createHash('sha256').update(a).digest()
  const y = createHash('sha256').update(b).digest()
  return timingSafeEqual(x, y)
}

interface WompiEvent {
  event?: string
  data?: { transaction?: { id?: string; status?: string; reference?: string; amount_in_cents?: number } }
  signature?: { properties?: string[]; checksum?: string }
  timestamp?: number
}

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

/** Busca "transaction.status" dentro de data. */
const pick = (data: unknown, path: string) =>
  path.split('.').reduce<unknown>((v, k) => (v && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined), data)

/**
 * La firma de Wompi: SHA256 de los valores de signature.properties en orden, luego timestamp,
 * luego el secreto de eventos. Se compara con signature.checksum.
 */
export function validChecksum(e: WompiEvent, secret: string) {
  const props = e.signature?.properties
  const given = e.signature?.checksum
  if (!Array.isArray(props) || !props.length || !given || e.timestamp == null) return false
  const text = props.map(p => String(pick(e.data, p) ?? '')).join('') + String(e.timestamp) + secret
  const expected = createHash('sha256').update(text).digest('hex')
  return sameSecret(expected.toLowerCase(), String(given).toLowerCase())
}

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 })
    const events = process.env.WOMPI_EVENTS_SECRET
    const notify = process.env.NOTIFY_SECRET
    if (!events || !notify) return Response.json({ error: 'Faltan WOMPI_EVENTS_SECRET o NOTIFY_SECRET' }, { status: 500 })

    let e: WompiEvent
    try { e = (await req.json()) as WompiEvent } catch { return Response.json({ error: 'Cuerpo inválido' }, { status: 400 }) }
    if (!validChecksum(e, events)) return Response.json({ error: 'Firma inválida' }, { status: 401 })
    if (e.event !== 'transaction.updated') return Response.json({ ok: true, ignored: e.event })

    const t = e.data?.transaction
    if (!t?.reference || !t.status) return Response.json({ error: 'Transacción incompleta' }, { status: 400 })
    const r = await rpc('payment_update', {
      p_secret: notify, p_reference: t.reference, p_status: t.status, p_tx: t.id ?? '', p_amount_cents: t.amount_in_cents ?? 0,
    })
    // Una referencia que no es de esta tienda no se reintenta: se responde bien para que Wompi no insista.
    if (!r.ok) return Response.json({ ok: false, error: (r.body as { message?: string } | null)?.message ?? 'No se pudo registrar' }, { status: 200 })
    return Response.json({ ok: true, result: r.body })
  },
}
