import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { afterEach, beforeEach, test } from 'node:test'
import estado, { wompiApi } from '../api/wompi-estado.ts'
import evento, { validChecksum } from '../api/wompi-evento.ts'
import firma, { integritySignature } from '../api/wompi-firma.ts'

const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const post = (url: string, body: unknown) => new Request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

type Call = { url: string; body: Record<string, unknown> | null }
let calls: Call[] = []
let replies: ((url: string) => Response | undefined)[] = []
const realFetch = globalThis.fetch

beforeEach(() => {
  calls = []
  replies = []
  process.env.VITE_SUPABASE_URL = 'https://proyecto.supabase.co'
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_prueba'
  process.env.NOTIFY_SECRET = 'secreto-tienda'
  process.env.WOMPI_INTEGRITY_SECRET = 'test_integrity_abc'
  process.env.WOMPI_EVENTS_SECRET = 'test_events_xyz'
  process.env.VITE_WOMPI_PUBLIC_KEY = 'pub_test_123'
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null })
    for (const r of replies) { const out = r(url); if (out) return out }
    return new Response('{}', { status: 200 })
  }) as typeof fetch
})
afterEach(() => { globalThis.fetch = realFetch })

const event = (status = 'APPROVED', amount = 9600000) => {
  const data = { transaction: { id: '1234-1700000000-12345', status, reference: 'ABC123-1001', amount_in_cents: amount } }
  const timestamp = 1700000000
  const properties = ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
  const checksum = sha(`${data.transaction.id}${status}${amount}${timestamp}test_events_xyz`)
  return { event: 'transaction.updated', data, signature: { properties, checksum }, timestamp }
}

test('la firma de integridad concatena referencia, centavos, moneda y secreto en ese orden', () => {
  assert.equal(integritySignature('ABC123-1001', 9600000, 'COP', 'secreto'), sha('ABC123-10019600000COPsecreto'))
})

test('la firma usa el total de la base de datos y no firma pedidos contra entrega', async () => {
  replies.push(url => url.endsWith('/rpc/payment_info')
    ? Response.json({ reference: 'ABC123-1001', amountInCents: 9600000, status: 'pendiente', method: 'wompi' }) : undefined)
  const res = await firma.fetch(post('https://tienda/api/wompi-firma', { code: 'abc123', amountInCents: 1 }))
  assert.equal(res.status, 200)
  const body = await res.json() as { signature: string; amountInCents: number }
  assert.equal(body.amountInCents, 9600000)
  assert.equal(body.signature, sha('ABC123-10019600000COPtest_integrity_abc'))
  assert.deepEqual(calls[0].body, { p_secret: 'secreto-tienda', p_code: 'ABC123' })

  replies.unshift(url => url.endsWith('/rpc/payment_info')
    ? Response.json({ reference: 'X-1', amountInCents: 1, status: 'pendiente', method: 'contraentrega' }) : undefined)
  assert.equal((await firma.fetch(post('https://tienda/api/wompi-firma', { code: 'abc123' }))).status, 409)
})

test('el aviso de Wompi solo se acepta con la firma correcta', () => {
  const e = event()
  assert.equal(validChecksum(e, 'test_events_xyz'), true)
  assert.equal(validChecksum({ ...e, signature: { ...e.signature, checksum: e.signature.checksum.toUpperCase() } }, 'test_events_xyz'), true)
  assert.equal(validChecksum(e, 'otro-secreto'), false)
  const tampered = { ...e, data: { transaction: { ...e.data.transaction, amount_in_cents: 100 } } }
  assert.equal(validChecksum(tampered, 'test_events_xyz'), false, 'cambiar el valor rompe la firma')
})

test('un aviso válido marca el pago en la base de datos con la referencia, el estado y el valor', async () => {
  const res = await evento.fetch(post('https://tienda/api/wompi-evento', event()))
  assert.equal(res.status, 200)
  const call = calls.find(c => c.url.endsWith('/rpc/payment_update'))!
  assert.deepEqual(call.body, { p_secret: 'secreto-tienda', p_reference: 'ABC123-1001', p_status: 'APPROVED', p_tx: '1234-1700000000-12345', p_amount_cents: 9600000 })
  const bad = event(); bad.signature.checksum = 'falsa'
  assert.equal((await evento.fetch(post('https://tienda/api/wompi-evento', bad))).status, 401)
  assert.equal(calls.filter(c => c.url.endsWith('/rpc/payment_update')).length, 1, 'el aviso falso no llega a la base de datos')
})

test('al volver del pago se consulta la transacción en Wompi y debe ser de ese pedido', async () => {
  assert.equal(wompiApi('pub_test_1'), 'https://sandbox.wompi.co/v1')
  assert.equal(wompiApi('pub_prod_1'), 'https://production.wompi.co/v1')
  replies.push(url => url.startsWith('https://sandbox.wompi.co/v1/transactions/')
    ? Response.json({ data: { id: '1234-1700000000-999', status: 'APPROVED', reference: 'ABC123-1001', amount_in_cents: 9600000 } }) : undefined)
  const ok = await estado.fetch(post('https://tienda/api/wompi-estado', { code: 'ABC123', id: '1234-1700000000-999' }))
  assert.equal(ok.status, 200)
  assert.equal(calls.find(c => c.url.endsWith('/rpc/payment_update'))?.body?.p_amount_cents, 9600000)
  const other = await estado.fetch(post('https://tienda/api/wompi-estado', { code: 'ZZZ999', id: '1234-1700000000-999' }))
  assert.equal(other.status, 400, 'una transacción de otro pedido no se registra')
})
