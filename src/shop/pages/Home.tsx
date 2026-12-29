import { Link } from 'react-router-dom'
import { useCatalog } from '../../data/hooks.tsx'
import { sellable } from '../../domain/pricing.ts'
import { Icon } from '../../ui/Icon.tsx'
import { photoOf, ProductImage } from '../../ui/ProductImage.tsx'
import { RECIPES } from '../../domain/recipes.ts'
import { ProductCard } from '../ProductCard.tsx'
import { RecipeCard } from './Recipes.tsx'

const HOME_RECIPES = ['camarones-al-ajillo', 'salmon-teriyaki', 'poke-de-salmon']

export function Home() {
  const catalog = useCatalog()
  const live = catalog.products.filter(p => sellable(p, catalog))
  const featured = live.filter(p => p.featured)
  // Siempre 8 para llenar dos filas: primero los destacados y después el resto.
  const shown = [...featured, ...live.filter(p => !p.featured)].slice(0, 8)
  const cats = catalog.categories.filter(c => live.some(p => p.categoryId === c.id)).sort((a, b) => a.position - b.position)
  const ideas = RECIPES.filter(r => HOME_RECIPES.includes(r.slug))
  const { settings } = catalog

  return (
    <>
      <div className="home-dark">
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy hero-in">
            {settings.tagline && <span className="eyebrow">{settings.tagline}</span>}
            <h1 className="display hero-title">{settings.heroTitle}</h1>
            <p className="hero-text">{settings.heroText}</p>
            <div className="hero-cta">
              <Link to="/tienda" className="btn btn-accent btn-lg">Comprar ahora <Icon name="right" size={18} /></Link>
            </div>
            <ul className="hero-trust">
              <li><Icon name="snow" size={18} /> Entrega en frío</li>
              <li><Icon name="box" size={18} /> Empacado al vacío</li>
              <li><Icon name="shield" size={18} /> Pago seguro</li>
            </ul>
          </div>
          <div className="hero-collage hero-in-2" aria-hidden="true">
            <img className="hc-a" src="/fotos/salmon-porcionado.webp" alt="" />
            <img className="hc-b" src="/fotos/camaron-grande.webp" alt="" />
            <img className="hc-c" src="/fotos/langostino-16-20.webp" alt="" />
            <span className="hc-badge">Llega<br />en frío</span>
          </div>
        </div>
      </section>
      <svg className="home-wave" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
        <path className="hw-back" d="M0 58 C 240 8 480 8 720 46 S 1200 102 1440 40 V120 H0 Z" />
        <path className="hw-front" d="M0 86 C 260 40 520 44 760 76 S 1220 112 1440 70 V120 H0 Z" />
      </svg>
      </div>

      <div className="home-light">
      <section className="wrap section home-cats">
        <div className="sec-head" data-reveal>
          <h2 className="display h-sec">Compra por <em>categoría</em></h2>
          <Link to="/tienda" className="home-all">Ver catálogo completo <Icon name="right" size={16} /></Link>
        </div>
        <div className="cat-grid" data-stagger>
          {cats.map(c => {
            const sample = live.find(p => p.categoryId === c.id && photoOf(p)) ?? live.find(p => p.categoryId === c.id)
            const n = live.filter(p => p.categoryId === c.id).length
            return (
              <Link key={c.id} to={`/categoria/${c.slug}`} className="cat-tile">
                <div className="cat-img">{sample && <ProductImage product={sample} />}</div>
                <div className="cat-text">
                  <strong>{c.name}</strong>
                  <span className="faint">{n} {n === 1 ? 'producto' : 'productos'}</span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="wrap section">
        <div className="sec-head" data-reveal>
          <h2 className="display h-sec">Los más <em>pedidos</em></h2>
          <Link to="/tienda" className="link">Ver todo</Link>
        </div>
        <div className="pgrid" data-stagger>
          {shown.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <section className="wrap section">
        <div className="recipes-band">
          <div className="sec-head" data-reveal>
            <h2 className="display h-sec">Ideas para <em>cocinar</em></h2>
            <Link to="/recetas" className="link">Ver recetas</Link>
          </div>
          <div className="rgrid" data-stagger>
            {ideas.map(r => <RecipeCard key={r.slug} recipe={r} />)}
          </div>
        </div>
      </section>

      <section className="steps-band">
        <div className="wrap">
          <h2 className="display h-sec" data-reveal>Así de <em>fácil</em></h2>
          <ol className="steps" data-stagger>
            <li><span className="step-n">1</span><strong>Elige tus productos</strong><p>Escoge el corte y la presentación que necesitas.</p></li>
            <li><span className="step-n">2</span><strong>Paga como prefieras</strong><p>En línea con tarjeta, PSE o Nequi, o al recibir.</p></li>
            <li><span className="step-n">3</span><strong>Recíbelo en frío</strong><p>Lo llevamos a tu puerta y sigues tu pedido en tiempo real.</p></li>
          </ol>
        </div>
      </section>
      </div>
    </>
  )
}
