import { createHash, timingSafeEqual } from 'node:crypto'

/** Compara dos secretos sin dar pistas por el tiempo que tarda la comparación. */
function sameSecret(a: string, b: string) {
  const x = createHash('sha256').update(a).digest()
  const y = createHash('sha256').update(b).digest()
  return timingSafeEqual(x, y)
}

/**
 * Función de Vercel: correos al cliente.
 *
 * La base de datos la llama cuando se aprueba un pago, cuando llega un pedido contra entrega
 * y cuando se entrega un pedido,
 * con el secreto de private.notify_config en el encabezado x-notify-secret.
 * El correo sale por Resend. Variables en Vercel:
 *   NOTIFY_SECRET   el mismo secreto de private.notify_config
 *   RESEND_API_KEY  la llave de Resend
 *   EMAIL_FROM      el remitente, por ejemplo: G&O Market <pedidos@dominio.co>
 */

interface Line { name: string; presentation: string; qty: number; unit: number }
interface Payload {
  kind: 'pago' | 'pedido' | 'entrega'
  order: {
    num: number; code: string; customer: { name: string; email: string }
    zoneName: string; address: string; notes: string; lines: Line[]
    subtotal: number; delivery: number; total: number
    payment: { method: string; reference: string }
    billing: { docType: string; docNumber: string; name: string; email: string } | null
  }
  store: { name: string; whatsapp: string; email: string; city: string; address: string }
}

const COP = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const money = (n: number) => COP.format(n).replace(/ /g, ' ')
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const METHOD: Record<string, string> = { tarjeta: 'Tarjeta', pse: 'PSE', nequi: 'Nequi', wompi: 'Wompi', contraentrega: 'Contra entrega' }

/** Arma el asunto, el HTML y el texto plano del correo. */
export function buildEmail(p: Payload, origin: string) {
  const o = p.order
  const first = o.customer.name.split(' ')[0]
  const track = `${origin}/pedido/${o.code}`
  const wa = `https://wa.me/${p.store.whatsapp.replace(/\D/g, '')}`
  const cod = p.kind === 'pedido'
  const paid = p.kind === 'pago' || cod

  const subject = p.kind === 'pago'
    ? `Comprobante de tu pedido #${o.num} · ${p.store.name}`
    : cod ? `Recibimos tu pedido #${o.num} · ${p.store.name}`
      : `Tu pedido #${o.num} fue entregado · ${p.store.name}`

  const rows = o.lines.map(l => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #eee6dc">${l.qty} x ${esc(l.name)} <span style="color:#85908e">${esc(l.presentation)}</span></td>
      <td style="padding:8px 0;border-bottom:1px solid #eee6dc;text-align:right;white-space:nowrap">${money(l.qty * l.unit)}</td>
    </tr>`).join('')

  const docNote = o.billing
    ? `Pediste <strong>factura electrónica</strong> a nombre de ${esc(o.billing.name)}, ${esc(o.billing.docType)} ${esc(o.billing.docNumber)}. Te llega aparte a ${esc(o.billing.email)} cuando se emita.`
    : 'Este correo es tu comprobante de compra.'

  const intro = cod
    ? `Hola ${esc(first)}, recibimos tu pedido y ya lo estamos alistando. Lo pagas al recibirlo, en efectivo o transferencia.`
    : paid
    ? `Hola ${esc(first)}, recibimos tu pago y ya estamos alistando tu pedido. Aquí está el detalle.`
    : `Hola ${esc(first)}, tu pedido llegó a ${esc(o.address)}. Gracias por comprar en ${esc(p.store.name)}, ¡buen provecho!`

  const detail = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;color:#13211f;margin-top:18px">
      ${rows}
      <tr><td style="padding:8px 0;color:#4c5a58">Subtotal</td><td style="padding:8px 0;text-align:right">${money(o.subtotal)}</td></tr>
      <tr><td style="padding:4px 0;color:#4c5a58">Domicilio · ${esc(o.zoneName)}</td><td style="padding:4px 0;text-align:right">${o.delivery ? money(o.delivery) : 'Gratis'}</td></tr>
      <tr><td style="padding:10px 0;font-weight:800;font-size:17px">${cod ? 'Total a pagar al recibir' : 'Total pagado'}</td><td style="padding:10px 0;text-align:right;font-weight:800;font-size:17px">${money(o.total)}</td></tr>
    </table>
    <p style="margin:14px 0 0;color:#4c5a58;font-size:14px">${cod ? 'Pago contra entrega' : `Pagado con ${esc(METHOD[o.payment.method] ?? o.payment.method)}`} · referencia ${esc(o.payment.reference)}</p>
    <p style="margin:6px 0 0;color:#4c5a58;font-size:14px">Entrega en ${esc(o.address)}, ${esc(o.zoneName)}${o.notes ? ` · ${esc(o.notes)}` : ''}</p>`

  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#f3f0eb;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f0eb;padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden">
        <tr><td style="background:#0e3b43;padding:20px 24px;color:#fbf8f4;font-size:20px;font-weight:700;font-family:Georgia,serif">${esc(p.store.name)}</td></tr>
        <tr><td style="padding:24px">
          <p style="margin:0;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#e2643f">${cod ? 'Pedido recibido' : paid ? 'Comprobante de compra' : 'Pedido entregado'}</p>
          <h1 style="margin:6px 0 12px;font-size:24px;color:#0e3b43;font-family:Georgia,serif">Pedido #${o.num}</h1>
          <p style="margin:0;font-size:15px;line-height:1.55;color:#13211f">${intro}</p>
          ${paid ? detail : ''}
          <p style="margin:18px 0 0;padding:12px 14px;background:#f4efe8;border-radius:10px;font-size:14px;color:#4c5a58">${paid ? docNote : `Código de tu pedido: <strong>${esc(o.code)}</strong>`}</p>
          <p style="margin:22px 0 0"><a href="${esc(track)}" style="display:inline-block;background:#f07b5a;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">Ver mi pedido</a></p>
          <p style="margin:20px 0 0;font-size:13px;color:#85908e">¿Alguna pregunta? Escríbenos por <a href="${esc(wa)}" style="color:#0e3b43">WhatsApp</a>${p.store.email ? ` o a ${esc(p.store.email)}` : ''}.</p>
        </td></tr>
      </table>
    </td></tr>
  </table></body></html>`

  const text = [
    `${p.store.name} · ${cod ? 'Pedido recibido' : paid ? 'Comprobante de compra' : 'Pedido entregado'} · Pedido #${o.num}`,
    '',
    cod ? `Hola ${first}, recibimos tu pedido. Lo pagas al recibirlo.` : paid ? `Hola ${first}, recibimos tu pago y ya estamos alistando tu pedido.` : `Hola ${first}, tu pedido llegó. ¡Buen provecho!`,
    ...(paid ? ['', ...o.lines.map(l => `${l.qty} x ${l.name} ${l.presentation}: ${money(l.qty * l.unit)}`), '',
      `Domicilio: ${o.delivery ? money(o.delivery) : 'Gratis'}`, `${cod ? 'Total a pagar al recibir' : 'Total pagado'}: ${money(o.total)}`, '',
      o.billing ? `Factura electrónica a nombre de ${o.billing.name}: te llega aparte a ${o.billing.email}.` : 'Este correo es tu comprobante de compra.'] : []),
    '', `Ver tu pedido: ${track}`,
  ].join('\n')

  return { subject, html, text }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 })
    const secret = process.env.NOTIFY_SECRET
    if (!secret || !sameSecret(req.headers.get('x-notify-secret') ?? '', secret)) return Response.json({ error: 'No autorizado' }, { status: 401 })
    const key = process.env.RESEND_API_KEY
    const from = process.env.EMAIL_FROM
    if (!key || !from) return Response.json({ error: 'Faltan RESEND_API_KEY o EMAIL_FROM' }, { status: 503 })

    let p: Payload
    try { p = (await req.json()) as Payload } catch { return Response.json({ error: 'Cuerpo inválido' }, { status: 400 }) }
    const to = p?.order?.customer?.email?.trim()
    if (!['pago', 'pedido', 'entrega'].includes(p?.kind) || !to || !EMAIL.test(to) || !Array.isArray(p.order.lines))
      return Response.json({ error: 'Datos inválidos' }, { status: 400 })

    const { subject, html, text } = buildEmail(p, new URL(req.url).origin)
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        // Si la base de datos repite el aviso, Resend no manda el correo dos veces.
        'Idempotency-Key': `${p.order.code}-${p.kind}`,
      },
      body: JSON.stringify({ from, to: [to], subject, html, text, ...(p.store?.email ? { reply_to: p.store.email } : {}) }),
    })
    if (!res.ok) return Response.json({ error: 'Resend no aceptó el correo', status: res.status }, { status: 502 })
    return Response.json({ ok: true })
  },
}
