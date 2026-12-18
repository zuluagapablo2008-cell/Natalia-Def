import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EXAMPLE_PRODUCT_IDS, REAL_CATEGORIES, REAL_PRODUCTS } from '../src/domain/catalogoReal.ts'
import { fromPrice, isPriced, priceLines } from '../src/domain/pricing.ts'
import { RECIPE_EXTRAS } from '../src/domain/recipeExtras.ts'
import { RECIPE_TAGS, RECIPES, recipesWith } from '../src/domain/recipes.ts'
import { seedCatalog } from '../src/domain/seed.ts'

test('cada receta usa productos que existen en el catálogo real y está completa', () => {
  const ids = new Set(REAL_PRODUCTS.map(p => p.id))
  const slugs = new Set<string>()
  for (const r of RECIPES) {
    assert.ok(!slugs.has(r.slug), `receta repetida: ${r.slug}`)
    slugs.add(r.slug)
    assert.match(r.slug, /^[a-z0-9-]+$/)
    assert.ok(RECIPE_TAGS.includes(r.tag), `${r.slug} tiene un tipo desconocido`)
    assert.ok(r.products.length > 0 && !r.products[0].optional, `${r.slug} necesita un producto principal`)
    for (const p of r.products) assert.ok(ids.has(p.id), `${r.slug} usa ${p.id}, que no está en el catálogo`)
    assert.ok(r.ingredients.length >= 3 && r.steps.length >= 4, `${r.slug} está incompleta`)
  }
  assert.ok(RECIPES.length >= 15)
  assert.ok(RECIPE_TAGS.every(t => RECIPES.some(r => r.tag === t)), 'hay un tipo sin recetas')
})

test('cada receta trae su explicación completa', () => {
  const slugs = new Set(RECIPES.map(r => r.slug))
  for (const k of Object.keys(RECIPE_EXTRAS)) assert.ok(slugs.has(k), `explicación sin receta: ${k}`)
  for (const r of RECIPES) {
    assert.equal(r.stepTitles.length, r.steps.length, `${r.slug} tiene ${r.steps.length} pasos y ${r.stepTitles.length} títulos`)
    assert.ok(r.intro.length > 150, `${r.slug} necesita una introducción más larga`)
    assert.ok(r.tools.length >= 2 && r.before.length >= 1 && r.tips.length >= 2, `${r.slug} está incompleta`)
    assert.ok(r.doneWhen && r.serveWith && r.storage, `${r.slug} está incompleta`)
    const text = [r.intro, r.doneWhen, r.serveWith, r.storage, ...r.tools, ...r.before, ...r.stepTitles, ...r.tips].join(' ')
    assert.doesNotMatch(text, /[;()/]/, `${r.slug} usa punto y coma, paréntesis o barras`)
  }
})

test('las recetas de un producto empiezan por las que lo tienen de principal', () => {
  const list = recipesWith('camaron-mediano')
  assert.ok(list.length >= 2)
  assert.equal(list[0].products[0].id, 'camaron-mediano')
  assert.ok(list.some(r => r.slug === 'cazuela-de-mariscos'))
})

test('el catálogo real no choca con los productos de ejemplo que se borran', () => {
  const cats = new Set(REAL_CATEGORIES.map(c => c.id))
  for (const p of REAL_PRODUCTS) {
    assert.ok(!EXAMPLE_PRODUCT_IDS.includes(p.id), `${p.id} se borraría al cargar el catálogo`)
    assert.ok(cats.has(p.categoryId), `${p.id} tiene una categoría que no existe`)
    assert.match(p.id, /^[a-z0-9-]+$/)
  }
  assert.equal(new Set(REAL_PRODUCTS.map(p => p.id)).size, REAL_PRODUCTS.length)
})

test('un producto sin precio se muestra, pero no entra al carrito', () => {
  const c = seedCatalog()
  const p = c.products.find(x => x.id === 'salmon-filete')!
  p.presentations = [{ ...p.presentations[0], price: 0 }, { ...p.presentations[1], price: 90000 }]
  assert.equal(fromPrice(p), 90000)
  assert.ok(isPriced(p))
  const { lines, missing } = priceLines([
    { productId: p.id, presentationId: p.presentations[0].id, qty: 1 },
    { productId: p.id, presentationId: p.presentations[1].id, qty: 1 },
  ], c)
  assert.equal(lines.length, 1)
  assert.equal(missing.length, 1)
  p.presentations = p.presentations.map(x => ({ ...x, price: 0 }))
  assert.equal(fromPrice(p), 0)
  assert.ok(!isPriced(p))
})
