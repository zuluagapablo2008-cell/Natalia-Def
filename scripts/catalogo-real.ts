/**
 * Escribe supabase/catalogo-real.sql con las categorías y productos reales de src/domain/catalogoReal.ts.
 * Uso: node scripts/catalogo-real.ts
 *
 * El archivo borra los productos de ejemplo de la plantilla, deja las categorías en su orden
 * y agrega los productos reales sin precio. Se puede ejecutar varias veces: un producto real
 * que ya exista no se toca, así no se pierden los precios ni las fotos que ponga la dueña.
 */
import { writeFileSync } from 'node:fs'
import { EXAMPLE_PRODUCT_IDS, REAL_CATEGORIES, REAL_PRODUCTS } from '../src/domain/catalogoReal.ts'

const q = (s: string) => `'${s.replace(/'/g, "''")}'`
const j = (v: unknown) => `${q(JSON.stringify(v))}::jsonb`

const out: string[] = [
  '-- Catálogo real de G&O Market. Generado por scripts/catalogo-real.ts, no editar a mano.',
  '-- Se puede ejecutar varias veces: los productos reales que ya existan no se tocan.',
  '',
  'begin;',
  '',
  '-- 1. Quitar los productos de ejemplo de la plantilla.',
  `delete from public.products where id in (${EXAMPLE_PRODUCT_IDS.map(q).join(', ')});`,
  '',
  '-- 2. Categorías en el orden en que salen arriba en la tienda.',
  ...REAL_CATEGORIES.map(c =>
    `insert into public.categories (id, name, slug, position) values (${q(c.id)}, ${q(c.name)}, ${q(c.slug)}, ${c.position})
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;`),
  '',
  '-- 3. Productos reales, sin precio por ahora: la dueña lo pone desde el panel.',
  ...REAL_PRODUCTS.map(p =>
    `insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values (${q(p.id)}, ${q(p.name)}, ${q(p.id)}, ${q(p.categoryId)}, ${q(p.description)},
          ${j(p.presentations.map(x => ({ ...x, price: 0 })))}, true, ${p.featured ?? false})
  on conflict do nothing;`),
  '',
  'commit;',
  '',
]

writeFileSync(new URL('../supabase/catalogo-real.sql', import.meta.url), out.join('\n'))
console.log(`supabase/catalogo-real.sql: ${REAL_CATEGORIES.length} categorías y ${REAL_PRODUCTS.length} productos`)
