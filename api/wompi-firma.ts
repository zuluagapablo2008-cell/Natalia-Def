import { createHash } from 'node:crypto'

/**
 * Función de Vercel: firma de integridad de Wompi.
 * Wompi pide SHA256 de referencia + monto en centavos + moneda + secreto de integridad.
 * El secreto vive solo en el servidor, en la variable WOMPI_INTEGRITY_SECRET de Vercel.
 */
export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 })
    const secret = process.env.WOMPI_INTEGRITY_SECRET
    if (!secret) return Response.json({ error: 'Falta configurar WOMPI_INTEGRITY_SECRET' }, { status: 500 })

    let body: { reference?: unknown; amountInCents?: unknown; currency?: unknown }
    try { body = (await req.json()) as typeof body } catch { return Response.json({ error: 'Cuerpo inválido' }, { status: 400 }) }

    const reference = typeof body.reference === 'string' ? body.reference : ''
    const amount = Number(body.amountInCents)
    const currency = body.currency === 'COP' ? 'COP' : ''
    if (!/^[A-Z0-9-]{3,40}$/.test(reference) || !Number.isInteger(amount) || amount <= 0 || !currency)
      return Response.json({ error: 'Datos inválidos' }, { status: 400 })

    // Pendiente para la fase de Supabase: leer el total del pedido en la base de datos
    // en vez de confiar en el monto que manda el navegador.
    const signature = createHash('sha256').update(`${reference}${amount}${currency}${secret}`).digest('hex')
    return Response.json({ signature })
  },
}
