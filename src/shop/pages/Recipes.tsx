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
import { flyToCart, useGlider, usePassed } from '../../ui/motion.tsx'

/** El producto de la tienda para un ingrediente de la receta, si está a la venta. */
function shopProduct(catalog: Catalog, id: string): Product | undefined {
  const p = catalog.products.find(x => x.id === id)
  return p && sellable(p, catalog) ? p : undefined
}

/** La presentación que se agrega al carrito: la primera con precio que no esté agotada. */
function buyable(catalog: Catalog, p: Product) {
  return p.presentations.find(x => hasPrice(x) && !isSoldOut(catalog, p.id, x.id))
}

/** Recetas que ya tienen foto del plato servido en public/fotos/recetas. */
const RECIPE_PHOTOS = new Set<string>([
  'ceviche-de-camaron', 'camarones-al-ajillo', 'arroz-con-camarones', 'langostinos-mantequilla-ajo', 'pasta-camarones-cremosa', 'cazuela-de-mariscos', 'salmon-al-horno-limon', 'salmon-teriyaki', 'atun-sellado-ajonjoli', 'tilapia-al-limon-y-ajo', 'basa-en-salsa-de-coco', 'trucha-con-almendras', 'sudado-de-pescado', 'poke-de-salmon', 'bowl-de-atun-picante', 'ensalada-de-surimi', 'calamares-a-la-romana', 'gyozas-doradas', 'tacos-de-pescado', 'picada-de-mar',
])

/** Foto de la receta: la del plato servido, si no la del producto principal, o su ilustración. */
function RecipeImage({ recipe }: { recipe: Recipe }) {
  const catalog = useCatalog()
  const main = recipe.products[0]
  if (RECIPE_PHOTOS.has(recipe.slug)) {
    return <ProductImage product={{ images: [`/fotos/recetas/${recipe.slug}.webp`], name: recipe.title, categoryId: 'pescados' }} />
  }
  const p = catalog.products.find(x => x.id === main.id)
  const fallback = { id: main.id, images: [], name: recipe.title, categoryId: REAL_PRODUCTS.find(x => x.id === main.id)?.categoryId ?? 'pescados' }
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
  const tabsRef = useGlider<HTMLDivElement>(tag)

  return (
    <div className="wrap page-pad">
      <div className="rc-head">
        <span className="eyebrow">Recetas G&amp;O</span>
        <h1 className="display h-page">Ideas para cocinar <em>en casa</em></h1>
        <p className="faint">Recetas paso a paso con nuestros productos. Lo que necesitas de la tienda lo agregas al carrito desde la receta.</p>
      </div>
      <div className="rc-tags glider" ref={tabsRef} role="tablist" aria-label="Tipo de receta">
        {['', ...RECIPE_TAGS].map(t => (
          <button key={t || 'todas'} role="tab" aria-selected={tag === t} className={tag === t ? 'on' : ''}
            onClick={() => setParams(t ? { tipo: t } : {})}>
            {t || 'Todas'}
          </button>
        ))}
      </div>
      <div className="rgrid" data-stagger key={tag}>{list.map(r => <RecipeCard key={r.slug} recipe={r} />)}</div>
    </div>
  )
}

/** Estado de un producto de la receta en la tienda. */
function useShopItem(item: RecipeProduct) {
  const catalog = useCatalog()
  const p = shopProduct(catalog, item.id)
  const pres = p ? buyable(catalog, p) : undefined
  const status = !p ? 'Muy pronto en la tienda'
    : pres ? `${pres.label} a ${money(pres.price)}`
      : fromPrice(p) > 0 ? 'Agotado por hoy' : 'Precio por confirmar'
  return { p, pres, status }
}

/** Botón de compra con texto: agrega al carrito si hay precio, o lleva al producto. */
function BuyButton({ item, big }: { item: RecipeProduct; big?: boolean }) {
  const cart = useCart()
  const toast = useToast()
  const { p, pres } = useShopItem(item)
  if (!p) return null
  if (!pres) {
    return <Link to={`/producto/${p.slug}`} className={`btn btn-ghost ${big ? '' : 'btn-sm'}`}>Ver en la tienda</Link>
  }
  return (
    <button className={`btn btn-accent ${big ? '' : 'btn-sm'}`}
      onClick={e => { void flyToCart(e.currentTarget.parentElement?.querySelector('.rp-img, .rd-cta-img')); cart.add(p.id, pres.id); toast(`${item.name} agregado al carrito`) }}>
      <Icon name="cart" size={big ? 18 : 16} /> {big ? 'Comprar en la tienda' : 'Agregar'}
    </button>
  )
}

function ProductRow({ item }: { item: RecipeProduct }) {
  const { p, pres, status } = useShopItem(item)
  return (
    <li className="rp-row">
      <div className="rp-img">{p ? <ProductImage product={p} /> : <Icon name="box" size={20} />}</div>
      <div className="rp-text">
        {p ? <Link to={`/producto/${p.slug}`} className="rp-name">{item.name}</Link> : <span className="rp-name">{item.name}</span>}
        <span className="faint small">Para la receta: {item.amount}{item.optional ? ', opcional' : ''}</span>
        <span className={`small ${pres ? 'rp-price' : 'faint'}`}>{status}</span>
      </div>
      <BuyButton item={item} />
    </li>
  )
}

/** Tarjeta destacada del producto principal, junto al título de la receta. */
function MainProductCta({ recipe }: { recipe: Recipe }) {
  const main = recipe.products[0]
  const { p, status } = useShopItem(main)
  return (
    <div className="rd-cta">
      <div className="rd-cta-img">{p ? <ProductImage product={p} /> : <Icon name="box" size={22} />}</div>
      <div className="rd-cta-text">
        <span className="rd-cta-kicker">Consíguelo en G&amp;O Market</span>
        <strong>{main.name}</strong>
        <span className="small faint">{status}</span>
      </div>
      <BuyButton item={main} big />
    </div>
  )
}

export function RecipePage() {
  const { slug } = useParams()
  const catalog = useCatalog()
  const cart = useCart()
  const recipe = RECIPES.find(r => r.slug === slug)
  const [ctaRef, passed] = usePassed<HTMLDivElement>()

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
    void flyToCart(document.querySelector('.rd-img')).then(() => cart.setOpen(true))
  }
  const addAllLabel = ready.length === 1 ? 'Agregar al carrito' : `Agregar los ${ready.length} al carrito`
  const goToProducts = () => document.getElementById('de-la-tienda')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const more = RECIPES.filter(r => r.slug !== recipe.slug && r.tag === recipe.tag).slice(0, 3)
  const tips = [...(recipe.tip ? [recipe.tip] : []), ...recipe.tips]

  return (
    <div className="wrap page-pad rd-page">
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
          <div ref={ctaRef}><MainProductCta recipe={recipe} /></div>
        </div>
      </header>

      <section className="rd-about">
        <h2 className="rd-h">Sobre esta receta</h2>
        <p>{recipe.intro}</p>
      </section>

      <div className="rd-grid">
        <aside className="rd-side">
          <section className="rd-box rd-box-shop" id="de-la-tienda">
            <h2 className="rd-h">Lo que necesitas de G&amp;O Market</h2>
            <p className="small faint rd-box-sub">Cómpralo aquí mismo y te lo llevamos a la casa.</p>
            <ul className="rp-list">{recipe.products.map(i => <ProductRow key={i.id} item={i} />)}</ul>
            {ready.length > 0 && (
              <button className="btn btn-accent btn-block" onClick={addAll}>
                <Icon name="cart" size={18} /> {addAllLabel}
              </button>
            )}
          </section>
          <section className="rd-box">
            <h2 className="rd-h">Ingredientes</h2>
            <ul className="rd-ings">
              {recipe.products.map(i => (
                <li key={i.id}>
                  {i.amount} de {i.name.charAt(0).toLowerCase() + i.name.slice(1)}{i.optional ? ', opcional' : ''}
                  {' '}<button className="rd-badge" onClick={goToProducts}>En la tienda</button>
                </li>
              ))}
              {recipe.ingredients.map(x => <li key={x}>{x}</li>)}
            </ul>
          </section>
          <section className="rd-box">
            <h2 className="rd-h">Utensilios</h2>
            <ul className="rd-ings">{recipe.tools.map(x => <li key={x}>{x}</li>)}</ul>
          </section>
        </aside>

        <section className="rd-main">
          <div className="rd-before">
            <h2 className="rd-h">Antes de empezar</h2>
            <ul className="rd-checks">{recipe.before.map(x => <li key={x}><Icon name="check" size={16} /> <span>{x}</span></li>)}</ul>
          </div>

          <h2 className="rd-h">Preparación paso a paso</h2>
          <ol className="rd-steps" data-stagger>
            {recipe.steps.map((s, i) => (
              <li key={i}>
                <span className="rd-num">{i + 1}</span>
                <div><strong className="rd-step-title">{recipe.stepTitles[i]}</strong><p>{s}</p></div>
              </li>
            ))}
          </ol>

          <div className="rd-done">
            <h3><Icon name="check" size={18} /> Cómo saber que está listo</h3>
            <p>{recipe.doneWhen}</p>
          </div>

          <div className="rd-tips">
            <h3><Icon name="star" size={18} /> Consejos</h3>
            <ul>{tips.map(t => <li key={t}>{t}</li>)}</ul>
          </div>

          <div className="rd-two">
            <div className="rd-mini"><h3>Con qué servirlo</h3><p>{recipe.serveWith}</p></div>
            <div className="rd-mini"><h3>Cómo guardarlo</h3><p>{recipe.storage}</p></div>
          </div>

          <div className="rd-final">
            <div>
              <strong>¿Te antojaste?</strong>
              <p className="small">Todo lo de G&amp;O Market para esta receta te llega a la casa.</p>
            </div>
            {ready.length > 0
              ? <button className="btn btn-accent" onClick={addAll}><Icon name="cart" size={18} /> {addAllLabel}</button>
              : <button className="btn btn-ghost" onClick={goToProducts}>Ver los productos</button>}
          </div>
        </section>
      </div>

      {more.length > 0 && (
        <section className="section">
          <div className="sec-head">
            <h2 className="display h-sec">Más recetas de {recipe.tag.toLowerCase()}</h2>
            <Link to={`/recetas?tipo=${encodeURIComponent(recipe.tag)}`} className="link">Ver todas</Link>
          </div>
          <div className="rgrid" data-stagger>{more.map(r => <RecipeCard key={r.slug} recipe={r} />)}</div>
        </section>
      )}

      <div className={`rd-bar ${passed ? 'show' : ''}`}>
        <span className="small"><strong>{recipe.products.length === 1 ? '1 producto' : `${recipe.products.length} productos`}</strong> de la tienda para esta receta</span>
        {ready.length > 0
          ? <button className="btn btn-accent btn-sm" onClick={addAll}><Icon name="cart" size={16} /> Agregar</button>
          : <button className="btn btn-ghost btn-sm" onClick={goToProducts}>Ver</button>}
      </div>
    </div>
  )
}
