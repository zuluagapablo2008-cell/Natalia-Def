import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useCart } from '../../data/cart.tsx'
import { useCatalog } from '../../data/hooks.tsx'
import { REAL_PRODUCTS } from '../../domain/catalogoReal.ts'
import { isSoldOut } from '../../domain/inventory.ts'
import { fromPrice, hasPrice, sellable } from '../../domain/pricing.ts'
import { RECIPE_TAGS, RECIPES, type Recipe, type RecipeProduct } from '../../domain/recipes.ts'
import type { Catalog, Product } from '../../domain/types.ts'
import { money } from '../../domain/util.ts'
import { Icon } from '../../ui/Icon.tsx'
import { Empty } from '../../ui/kit.tsx'
import { ProductImage } from '../../ui/ProductImage.tsx'
import { useToast } from '../../ui/toast.tsx'

/** El producto de la tienda para un ingrediente de la receta, si está a la venta. */
function shopProduct(catalog: Catalog, id: string): Product | undefined {
  const p = catalog.products.find(x => x.id === id)
  return p && sellable(p, catalog) ? p : undefined
}

/** La presentación que se agrega al carrito: la primera con precio que no esté agotada. */
function buyable(catalog: Catalog, p: Product) {
  return p.presentations.find(x => hasPrice(x) && !isSoldOut(catalog, p.id, x.id))
}

/** Foto de la receta: la del producto principal, o su ilustración mientras no tenga foto. */
function RecipeImage({ recipe }: { recipe: Recipe }) {
  const catalog = useCatalog()
  const main = recipe.products[0]
  const p = catalog.products.find(x => x.id === main.id)
  const fallback = { images: [], name: recipe.title, categoryId: REAL_PRODUCTS.find(x => x.id === main.id)?.categoryId ?? 'pescados' }
  return <ProductImage product={p ?? fallback} />
}

function Meta({ recipe }: { recipe: Recipe }) {
  return (
    <div className="rc-meta">
      <span><Icon name="clock" size={15} /> {recipe.minutes} min</span>
      <span><Icon name="user" size={15} /> {recipe.servings} {recipe.servings === 1 ? 'persona' : 'personas'}</span>
      <span>{recipe.level}</span>
    </div>
  )
}

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <Link to={`/recetas/${recipe.slug}`} className="rcard">
      <div className="rcard-img"><RecipeImage recipe={recipe} /></div>
      <div className="rcard-body">
        <span className="eyebrow">{recipe.tag}</span>
        <strong className="rcard-title">{recipe.title}</strong>
        <p className="rcard-sum">{recipe.summary}</p>
        <Meta recipe={recipe} />
      </div>
    </Link>
  )
}

export function Recipes() {
  const [params, setParams] = useSearchParams()
  const tag = params.get('tipo') ?? ''
  const list = tag ? RECIPES.filter(r => r.tag === tag) : RECIPES

  return (
    <div className="wrap page-pad">
      <div className="rc-head">
        <span className="eyebrow">Recetas G&amp;O</span>
        <h1 className="display h-page">Ideas para cocinar en casa</h1>
        <p className="faint">Recetas paso a paso con nuestros productos. Lo que necesitas de la tienda lo agregas al carrito desde la receta.</p>
      </div>
      <div className="rc-tags" role="tablist" aria-label="Tipo de receta">
        {['', ...RECIPE_TAGS].map(t => (
          <button key={t || 'todas'} role="tab" aria-selected={tag === t} className={tag === t ? 'on' : ''}
            onClick={() => setParams(t ? { tipo: t } : {})}>
            {t || 'Todas'}
          </button>
        ))}
      </div>
      <div className="rgrid">{list.map(r => <RecipeCard key={r.slug} recipe={r} />)}</div>
    </div>
  )
}

function ProductRow({ item }: { item: RecipeProduct }) {
  const catalog = useCatalog()
  const cart = useCart()
  const toast = useToast()
  const p = shopProduct(catalog, item.id)
  const pres = p && buyable(catalog, p)
  const status = !p ? 'Muy pronto en la tienda'
    : pres ? `${pres.label} · ${money(pres.price)}`
      : fromPrice(p) > 0 ? 'Agotado por hoy' : 'Precio por confirmar'

  return (
    <li className="rp-row">
      <div className="rp-img">{p ? <ProductImage product={p} /> : <Icon name="box" size={20} />}</div>
      <div className="rp-text">
        {p ? <Link to={`/producto/${p.slug}`} className="rp-name">{item.name}</Link> : <span className="rp-name">{item.name}</span>}
        <span className="faint small">Para la receta: {item.amount}{item.optional ? ', opcional' : ''}</span>
        <span className={`small ${pres ? 'rp-price' : 'faint'}`}>{status}</span>
      </div>
      {p && pres && (
        <button className="pcard-add" aria-label={`Agregar ${item.name} al carrito`}
          onClick={() => { cart.add(p.id, pres.id); toast(`${item.name} agregado`) }}>
          <Icon name="plus" size={20} />
        </button>
      )}
    </li>
  )
}

export function RecipePage() {
  const { slug } = useParams()
  const catalog = useCatalog()
  const cart = useCart()
  const recipe = RECIPES.find(r => r.slug === slug)

  if (!recipe) {
    return (
      <div className="wrap page-pad">
        <Empty icon="list" title="No encontramos esta receta" action={<Link className="btn btn-primary" to="/recetas">Ver recetas</Link>} />
      </div>
    )
  }

  const ready = recipe.products
    .filter(i => !i.optional)
    .map(i => { const p = shopProduct(catalog, i.id); const pres = p && buyable(catalog, p); return p && pres ? { p, pres } : null })
    .filter(x => x !== null)
  const addAll = () => {
    ready.forEach(({ p, pres }) => cart.add(p.id, pres.id))
    cart.setOpen(true)
  }
  const more = RECIPES.filter(r => r.slug !== recipe.slug && r.tag === recipe.tag).slice(0, 3)

  return (
    <div className="wrap page-pad">
      <nav className="crumbs" aria-label="Ruta">
        <Link to="/">Inicio</Link><Icon name="right" size={14} />
        <Link to="/recetas">Recetas</Link><Icon name="right" size={14} />
        <span>{recipe.title}</span>
      </nav>

      <header className="rd-hero">
        <div className="rd-img"><RecipeImage recipe={recipe} /></div>
        <div className="rd-intro">
          <span className="eyebrow">{recipe.tag}</span>
          <h1 className="display pd-title">{recipe.title}</h1>
          <p className="pd-desc">{recipe.summary}</p>
          <Meta recipe={recipe} />
        </div>
      </header>

      <div className="rd-grid">
        <aside className="rd-side">
          <section className="rd-box">
            <h2 className="rd-h">De G&amp;O Market</h2>
            <ul className="rp-list">{recipe.products.map(i => <ProductRow key={i.id} item={i} />)}</ul>
            {ready.length > 0 && (
              <button className="btn btn-accent btn-block" onClick={addAll}>
                <Icon name="cart" size={18} /> {ready.length === 1 ? 'Agregar al carrito' : `Agregar los ${ready.length} al carrito`}
              </button>
            )}
          </section>
          <section className="rd-box">
            <h2 className="rd-h">Otros ingredientes</h2>
            <ul className="rd-ings">{recipe.ingredients.map(x => <li key={x}>{x}</li>)}</ul>
          </section>
        </aside>

        <section className="rd-main">
          <h2 className="rd-h">Preparación</h2>
          <ol className="rd-steps">{recipe.steps.map((s, i) => <li key={i}><span className="rd-num">{i + 1}</span><p>{s}</p></li>)}</ol>
          {recipe.tip && <p className="rd-tip"><Icon name="star" size={18} /> <span><strong>Consejo.</strong> {recipe.tip}</span></p>}
        </section>
      </div>

      {more.length > 0 && (
        <section className="section">
          <div className="sec-head">
            <h2 className="display h-sec">Más recetas de {recipe.tag.toLowerCase()}</h2>
            <Link to={`/recetas?tipo=${encodeURIComponent(recipe.tag)}`} className="link">Ver todas</Link>
          </div>
          <div className="rgrid">{more.map(r => <RecipeCard key={r.slug} recipe={r} />)}</div>
        </section>
      )}
    </div>
  )
}
