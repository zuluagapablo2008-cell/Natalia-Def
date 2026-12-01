import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { costsOf, jsonToOrder, productToRow, rowToOrder, rowToProduct } from '../src/data/supabaseMappers.ts'
import { buildReport } from '../src/domain/report.ts'
import { advance } from '../src/domain/orders.ts'

// Salidas reales de la base de datos, capturadas con scripts/probar-base-de-datos.sh
const fx = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'))

test('el pedido que recibe el cliente trae todo lo que muestra la pantalla y ningún costo', () => {
  const o = jsonToOrder(fx('settled'))
  assert.equal(typeof o.num, 'number')
  assert.match(o.code, /^[A-Z0-9]{6}$/)
  assert.equal(o.customer.name, 'Ana Ruiz')
  assert.equal(o.payment.status, 'aprobado')
  assert.equal(o.payment.reference, `${o.code}-${o.num}`)
  assert.equal(o.subtotal, 115000 + 2 * 39000)
  assert.equal(o.total, o.subtotal + o.delivery)
  assert.ok(o.lines.every(l => l.unitCost === 0))
  assert.equal(o.history[0].status, 'recibido')
  assert.ok(!Number.isNaN(new Date(o.createdAt).getTime()))
})

test('el pedido que ve la dueña trae los costos y sirve para los reportes', () => {
  const o = rowToOrder(fx('order_row'))
  assert.equal(o.lines[0].unitCost, 72000)
  assert.equal(o.courierId, null)
  const day = o.createdAt.slice(0, 10)
  const r = buildReport([o], day, day)
  assert.equal(r.count, 1)
  assert.equal(r.cost, 72000 + 2 * 26000)
  assert.equal(advance(o).status, 'preparacion')
})

test('un producto ida y vuelta conserva precios y separa los costos', () => {
  const row = fx('product_row')
  const p = rowToProduct(row, { '500g': 31000, '1kg': 60000 })
  assert.equal(p.categoryId, 'pescados')
  assert.deepEqual(p.presentations.map(x => [x.label, x.price, x.cost]), [['500 g', 46000, 31000], ['1 kg', 88000, 60000]])
  const back = productToRow(p)
  assert.ok(back.presentations.every(x => !('cost' in x)), 'el costo no puede ir en la tabla pública')
  assert.deepEqual(costsOf(p).costs, { '500g': 31000, '1kg': 60000 })
  assert.equal(rowToProduct(row).presentations[0].cost, 0)
})
