import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advance, cancel, canCancel, courierMessage, nextStatus } from '../src/domain/orders.ts'
import { DraftError, priceLines, quoteDraft } from '../src/domain/pricing.ts'
import { buildReport } from '../src/domain/report.ts'
import { seedCatalog, seedOrders } from '../src/domain/seed.ts'
import { money, slugify } from '../src/domain/util.ts'
import type { Order, OrderDraft } from '../src/domain/types.ts'

const draft = (over: Partial<OrderDraft> = {}): OrderDraft => ({
  customer: { name: 'Ana', phone: '3001234567', email: '' },
  zoneId: 'poblado',
  address: 'Calle 10 # 20 - 30',
  notes: '',
  items: [{ productId: 'salmon-filete', presentationId: '1kg', qty: 2 }],
  ...over,
})

test('el total usa los precios de la tienda y el domicilio de la zona', () => {
  const q = quoteDraft(draft(), seedCatalog())
  assert.equal(q.subtotal, 2 * 88000)
  assert.equal(q.delivery, 8000)
  assert.equal(q.total, 2 * 88000 + 8000)
  assert.equal(q.lines[0].unitCost, 60000)
})

test('un producto apagado no se puede comprar', () => {
  const c = seedCatalog()
  c.products.find(p => p.id === 'salmon-filete')!.active = false
  const { lines, missing } = priceLines(draft().items, c)
  assert.equal(lines.length, 0)
  assert.equal(missing.length, 1)
  assert.throws(() => quoteDraft(draft(), c), DraftError)
})

test('se valida zona, dirección, celular, mínimo y tienda cerrada', () => {
  const c = seedCatalog()
  assert.throws(() => quoteDraft(draft({ zoneId: 'no-existe' }), c), /zona/)
  assert.throws(() => quoteDraft(draft({ address: ' ' }), c), /dirección/)
  assert.throws(() => quoteDraft(draft({ customer: { name: 'Ana', phone: '12', email: '' } }), c), /celular/)
  assert.throws(() => quoteDraft(draft({ items: [{ productId: 'soya', presentationId: '250ml', qty: 1 }] }), c), /mínimo/)
  c.settings.open = false
  assert.throws(() => quoteDraft(draft(), c), /no está recibiendo/)
})

test('el pedido avanza en orden y no se cancela después de enviado', () => {
  const o = seedOrders().find(x => x.status === 'recibido')!
  assert.equal(nextStatus('recibido'), 'preparacion')
  const a = advance(o)
  assert.equal(a.status, 'preparacion')
  assert.equal(a.history.at(-1)?.status, 'preparacion')
  const b = advance(a)
  assert.equal(b.status, 'enviado')
  assert.equal(canCancel(b), false)
  assert.equal(cancel(b), b)
  assert.equal(advance(advance(b)).status, 'entregado')
})

test('el mensaje del domiciliario trae dirección, celular y productos', () => {
  const o = seedOrders()[0]
  const m = courierMessage(o)
  assert.match(m, new RegExp(`#${o.num}`))
  assert.ok(m.includes(o.address))
  assert.ok(m.includes(o.customer.phone))
  assert.ok(m.includes(o.lines[0].name))
})

test('el reporte suma ventas, costo y ganancia sin contar cancelados ni sin pagar', () => {
  const base = seedOrders()[0]
  const mk = (over: Partial<Order>): Order => ({ ...base, ...over })
  const day = '2026-11-20'
  const at = `${day}T15:00:00`
  const orders = [
    mk({ id: 'a', createdAt: new Date(at).toISOString(), subtotal: 100000, delivery: 8000, total: 108000,
      lines: [{ productId: 'x', presentationId: 'y', name: 'X', presentation: '1 kg', qty: 2, unit: 50000, unitCost: 30000 }] }),
    mk({ id: 'b', createdAt: new Date(at).toISOString(), status: 'cancelado' }),
    mk({ id: 'c', createdAt: new Date(at).toISOString(), payment: { ...base.payment, status: 'pendiente' } }),
  ]
  const r = buildReport(orders, day, day)
  assert.equal(r.count, 1)
  assert.equal(r.sales, 100000)
  assert.equal(r.delivery, 8000)
  assert.equal(r.cost, 60000)
  assert.equal(r.profit, 40000)
  assert.equal(r.byDay.length, 1)
  assert.equal(r.byProduct[0].qty, 2)
})

test('el reporte muestra también los días sin ventas', () => {
  const r = buildReport([], '2026-11-01', '2026-11-07')
  assert.equal(r.byDay.length, 7)
  assert.ok(r.byDay.every(d => d.sales === 0))
})

test('formatos', () => {
  assert.equal(money(46000), '$ 46.000')
  assert.equal(slugify('Salmón en Filete 1 kg'), 'salmon-en-filete-1-kg')
})
