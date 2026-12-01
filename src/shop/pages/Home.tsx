import { Link } from 'react-router-dom'
import { BRAND } from '../../brand.ts'
import { useCatalog } from '../../data/hooks.tsx'
import { sellable } from '../../domain/pricing.ts'
import { Icon } from '../../ui/Icon.tsx'
import { ProductImage } from '../../ui/ProductImage.tsx'
import { ProductCard } from '../ProductCard.tsx'

export function Home() {
  const catalog = useCatalog()
  const live = catalog.products.filter(p => sellable(p, catalog))
  const featured = live.filter(p => p.featured)
  // Siempre 8 para llenar dos filas: primero los destacados y después el resto.
  const shown = [...featured, ...live.filter(p => !p.featured)].slice(0, 8)
  const cats = catalog.categories.slice().sort((a, b) => a.position - b.position)
  const hero = live.find(p => p.featured) ?? live[0]

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">{BRAND.tagline}</span>
            <h1 className="display hero-title">{BRAND.heroTitle}</h1>
            <p className="hero-text">{BRAND.heroText}</p>
            <div className="hero-cta">
              <Link to="/tienda" className="btn btn-accent btn-lg">Comprar ahora <Icon name="right" size={18} /></Link>
              <Link to="/categoria/sushi-en-casa" className="btn btn-ghost btn-lg hero-ghost">Kit de sushi</Link>
            </div>
            <ul className="hero-trust">
              <li><Icon name="snow" size={18} /> Entrega en frío</li>
              <li><Icon name="box" size={18} /> Empacado al vacío</li>
              <li><Icon name="shield" size={18} /> Pago seguro</li>
            </ul>
          </div>
          {hero && (
            <Link to={`/producto/${hero.slug}`} className="hero-visual" aria-label={hero.name}>
              <div className="hero-plate"><ProductImage product={hero} /></div>
              <div className="hero-tag">
                <span className="faint">Más pedido</span>
                <strong>{hero.name}</strong>
              </div>
            </Link>
          )}
        </div>
      </section>

      <section className="wrap section">
        <div className="sec-head">
          <h2 className="display h-sec">Compra por categoría</h2>
        </div>
        <div className="cat-grid">
          {cats.map(c => {
            const sample = live.find(p => p.categoryId === c.id)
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
        <div className="sec-head">
          <h2 className="display h-sec">Los favoritos</h2>
          <Link to="/tienda" className="link">Ver todo</Link>
        </div>
        <div className="pgrid">
          {shown.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <section className="steps-band">
        <div className="wrap">
          <h2 className="display h-sec">Así de fácil</h2>
          <ol className="steps">
            <li><span className="step-n">1</span><strong>Elige tus productos</strong><p>Escoge el corte y la presentación que necesitas.</p></li>
            <li><span className="step-n">2</span><strong>Paga en línea</strong><p>Con tarjeta, PSE o Nequi a través de Wompi.</p></li>
            <li><span className="step-n">3</span><strong>Recíbelo en frío</strong><p>Lo llevamos a tu puerta y sigues tu pedido en tiempo real.</p></li>
          </ol>
        </div>
      </section>
    </>
  )
}
