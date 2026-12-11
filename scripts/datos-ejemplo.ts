/**
 * Escribe supabase/datos-ejemplo.sql con las categorías, productos, zonas y domiciliarios de ejemplo.
 * Uso: node scripts/datos-ejemplo.ts
 */
import { writeFileSync } from 'node:fs'
import { SEED_CATEGORIES, SEED_COURIERS, SEED_PRODUCTS, SEED_STOCK, SEED_ZONES, seedCatalog } from '../src/domain/seed.ts'

const q = (s: string) => `'${s.replace(/'/g, "''")}'`
const j = (v: unknown) => `${q(JSON.stringify(v))}::jsonb`
const s = seedCatalog().settings

const out: string[] = [
  '-- Datos de ejemplo para arrancar. Generado por scripts/datos-ejemplo.ts, no editar a mano.',
  '-- Se puede ejecutar varias veces: actualiza lo que ya existe.',
  '',
  `update public.settings set notice = ${q(s.notice)}, hours = ${q(s.hours)}, min_order = ${s.minOrder},
  free_delivery_from = ${s.freeDeliveryFrom}, policies = ${q(s.policies)} where id = 1;`,
  '',
  ...SEED_CATEGORIES.map(c =>
    `insert into public.categories (id, name, slug, position) values (${q(c.id)}, ${q(c.name)}, ${q(c.slug)}, ${c.position})
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;`),
  '',
  ...SEED_PRODUCTS.flatMap(p => [
    `insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values (${q(p.id)}, ${q(p.name)}, ${q(p.slug)}, ${q(p.categoryId)}, ${q(p.description)},
          ${j(p.presentations.map(({ id, label, price }) => ({ id, label, price })))}, ${p.active}, ${p.featured})
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;`,
    `insert into public.product_costs (product_id, costs) values (${q(p.id)}, ${j(Object.fromEntries(p.presentations.map(x => [x.id, x.cost])))})
  on conflict (product_id) do update set costs = excluded.costs;`,
  ]),
  '',
  ...SEED_ZONES.map(z =>
    `insert into public.zones (id, name, fee) values (${q(z.id)}, ${q(z.name)}, ${z.fee})
  on conflict (id) do update set name = excluded.name, fee = excluded.fee;`),
  '',
  '-- Existencias de ejemplo. Solo se crean si no existen, para no pisar un conteo real.',
  ...SEED_STOCK.map(i =>
    `insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values (${q(i.productId)}, ${q(i.presentationId)}, ${i.tracked}, ${i.stock}, ${i.minStock})
  on conflict (product_id, presentation_id) do nothing;`),
  '',
  ...SEED_COURIERS.map(c =>
    `insert into public.couriers (id, name, phone) values (${q(c.id)}, ${q(c.name)}, ${q(c.phone)})
  on conflict (id) do update set name = excluded.name, phone = excluded.phone;`),
  '',
]

writeFileSync(new URL('../supabase/datos-ejemplo.sql', import.meta.url), out.join('\n'))

// Solo las existencias, para un proyecto que ya tiene sus productos y no se quieren tocar.
const stock = [
  '-- Existencias de ejemplo para los productos de ejemplo. Generado por scripts/datos-ejemplo.ts, no editar a mano.',
  '-- No cambia productos, precios ni ajustes. Solo crea las existencias que no existan.',
  '',
  ...SEED_STOCK.map(i =>
    `insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select ${q(i.productId)}, ${q(i.presentationId)}, ${i.tracked}, ${i.stock}, ${i.minStock}
  where exists (select 1 from public.products where id = ${q(i.productId)})
  on conflict (product_id, presentation_id) do nothing;`),
  '',
]
writeFileSync(new URL('../supabase/inventario-ejemplo.sql', import.meta.url), stock.join('\n'))
console.log('supabase/datos-ejemplo.sql y supabase/inventario-ejemplo.sql listos')
