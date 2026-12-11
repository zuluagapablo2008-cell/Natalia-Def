import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import handler, { buildEmail } from '../api/correo.ts'

// El pedido tal como lo manda la base de datos en el aviso
const order = JSON.parse(readFileSync(new URL('./fixtures/settled.json', import.meta.url), 'utf8'))
const store = { name: 'G&O Market', whatsapp: '573105551234', email: 'hola@gomarket.co', city: 'Medellín', address: '' }
const payload = (kind: 'pago' | 'entrega', o = order) => ({ kind, order: o, store })

const post = (body: unknown, secret?: string) => new Request('https://tienda.prueba/api/correo', {
  method: 'POST', headers: { 'content-type': 'application/json', ...(secret ? { 'x-notify-secret': secret } : {}) }, body: JSON.stringify(body),
})

test('el comprobante trae productos, totales, factura pedida y el enlace del pedido', () => {
  const e = buildEmail(payload('pago'), 'https://tienda.prueba')
  assert.match(e.subject, new RegExp(`Comprobante de tu pedido #${order.num}`))
  assert.ok(e.html.includes('Kit sushi para 4'))
  assert.ok(e.html.includes('$ 193.000'), 'subtotal')
  assert.ok(e.html.includes('factura electrónica'), 'avisa que la factura llega aparte')
  assert.ok(e.html.includes(`https://tienda.prueba/pedido/${order.code}`))
  assert.ok(e.text.includes('Total pagado'))
})

test('el aviso de entrega es corto y sin el detalle de pago', () => {
  const e = buildEmail(payload('entrega'), 'https://tienda.prueba')
  assert.match(e.subject, /fue entregado/)
  assert.ok(!e.html.includes('Total pagado'))
})

test('lo que escribió el cliente no se puede colar como HTML', () => {
  const evil = { ...order, address: '<script>alert(1)</script>', customer: { ...order.customer, name: '<b>Ana</b>' } }
  const e = buildEmail(payload('pago', evil), 'https://tienda.prueba')
  assert.ok(!e.html.includes('<script>'))
  assert.ok(e.html.includes('&lt;script&gt;'))
})

test('sin el secreto no manda nada, y sin Resend configurado lo dice', async () => {
  process.env.NOTIFY_SECRET = 'secreto-de-prueba'
  delete process.env.RESEND_API_KEY
  assert.equal((await handler.fetch(post(payload('pago')))).status, 401)
  assert.equal((await handler.fetch(post(payload('pago'), 'otro'))).status, 401)
  assert.equal((await handler.fetch(post(payload('pago'), 'secreto-de-prueba'))).status, 503)
})

test('con todo configurado le manda el correo al cliente por Resend, una sola vez por aviso', async () => {
  process.env.NOTIFY_SECRET = 'secreto-de-prueba'
  process.env.RESEND_API_KEY = 're_prueba'
  process.env.EMAIL_FROM = 'G&O Market <pedidos@gomarket.co>'
  const calls: { url: string; init: RequestInit }[] = []
  const realFetch = globalThis.fetch
  globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response('{"id":"1"}', { status: 200 }) }) as typeof fetch
  try {
    const res = await handler.fetch(post(payload('pago'), 'secreto-de-prueba'))
    assert.equal(res.status, 200)
    assert.equal(calls.length, 1)
    assert.equal(calls[0].url, 'https://api.resend.com/emails')
    const body = JSON.parse(String(calls[0].init.body))
    assert.deepEqual(body.to, [order.customer.email])
    assert.equal(body.reply_to, 'hola@gomarket.co')
    assert.equal((calls[0].init.headers as Record<string, string>)['Idempotency-Key'], `${order.code}-pago`)
    assert.equal((await handler.fetch(post({ kind: 'otro', order, store }, 'secreto-de-prueba'))).status, 400)
  } finally {
    globalThis.fetch = realFetch
  }
})
