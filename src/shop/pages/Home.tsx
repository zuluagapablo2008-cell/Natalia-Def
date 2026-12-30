import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../../data/hooks.tsx'
import { sellable } from '../../domain/pricing.ts'
import { Icon } from '../../ui/Icon.tsx'
import { photoOf, ProductImage } from '../../ui/ProductImage.tsx'
import { RECIPES } from '../../domain/recipes.ts'
import { ProductCard } from '../ProductCard.tsx'
import { RecipeCard } from './Recipes.tsx'

const HOME_RECIPES = ['camarones-al-ajillo', 'salmon-teriyaki', 'poke-de-salmon']

/**
 * El salmón de "Así de fácil" avanza con el scroll: su posición es lo que se ha recorrido
 * de la sección, de 0 a 1, y enciende el paso por el que va pasando.
 */
function useScrollSwim() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let frame = 0
    let still = 0
    const update = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      // Empieza cuando la sección asoma abajo y termina cuando sale por arriba o se acaba la página.
      const startY = scrollY + r.top - vh * 0.9
      const endY = Math.min(document.documentElement.scrollHeight - vh, scrollY + r.bottom - vh * 0.4)
      const p = endY <= startY ? 1 : Math.min(1, Math.max(0, (scrollY - startY) / (endY - startY)))
      el.style.setProperty('--swim', p.toFixed(4))
      el.dataset.step = String(p < 0.34 ? 1 : p < 0.67 ? 2 : 3)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
      el.classList.add('is-swimming')
      clearTimeout(still)
      still = window.setTimeout(() => el.classList.remove('is-swimming'), 350)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
      clearTimeout(still)
    }
  }, [])
  return ref
}

/** Lo que va entre asteriscos en el título sale en cursiva coral: "Cocina *como en el mar,* sin salir de casa". */
function emphasize(text: string) {
  return text.split('*').map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))
}

export function Home() {
  const catalog = useCatalog()
  const live = catalog.products.filter(p => sellable(p, catalog))
  const featured = live.filter(p => p.featured)
  // Siempre 8 para llenar dos filas: primero los destacados y después el resto.
  const shown = [...featured, ...live.filter(p => !p.featured)].slice(0, 8)
  const cats = catalog.categories.filter(c => live.some(p => p.categoryId === c.id)).sort((a, b) => a.position - b.position)
  const ideas = RECIPES.filter(r => HOME_RECIPES.includes(r.slug))
  const { settings } = catalog
  const swimRef = useScrollSwim()

  return (
    <>
      <div className="home-dark">
      <section className="hero hero-sea">
        <div className="hs-photo" aria-hidden="true">
          <img src="/fotos/recetas/ceviche-de-camaron.webp" alt="" />
        </div>
        <div className="hs-seal hero-in-2" aria-hidden="true">
          <svg className="hs-ring" viewBox="0 0 150 150">
            <defs><path id="hs-ring-path" d="M75 75m-58 0a58 58 0 1 1 116 0a58 58 0 1 1-116 0" /></defs>
            <text><textPath href="#hs-ring-path">CALIDAD DEL MAR · G&amp;O MARKET · MEDELLÍN ·</textPath></text>
          </svg>
          <span className="hs-seal-in"><strong>G&amp;O</strong><em>fresco</em></span>
        </div>
        <div className="wrap hs-copy hero-in">
          {settings.tagline && <span className="eyebrow">{settings.tagline}</span>}
          <h1 className="display hero-title">{emphasize(settings.heroTitle)}</h1>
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
          <div className="steps-wrap" data-reveal data-step="1" ref={swimRef}>
            <div className="steps-track" aria-hidden="true">
              <span className="steps-dot" /><span className="steps-dot" /><span className="steps-dot" />
              <span className="steps-swim">
                <svg viewBox="0 0 124 48" width="124" height="48">
                  <g className="sw-knife">
                    <rect x="2" y="20" width="15" height="8" rx="3" fill="#0a2e35" stroke="#fbf8f4" strokeWidth="1.5" />
                    <circle cx="7" cy="24" r="1.2" fill="#fbf8f4" /><circle cx="12" cy="24" r="1.2" fill="#fbf8f4" />
                    <path d="M17 19h15c6 0 10 2.4 11 5-1 2.6-5 5-11 5H17Z" fill="#dfe6e8" />
                    <path d="M17 26h20" stroke="#ffffff" strokeWidth="1.4" opacity=".8" />
                  </g>
                  <g className="sw-fish">
                    <path className="sw-tail" d="M60 24 47 12c2 5 2 19 0 24Z" fill="#e2643f" />
                    <path d="M58 24c9-11 27-15 44-11 8 2 15 6 19 11-4 5-11 9-19 11-17 4-35 0-44-11Z" fill="#f07b5a" />
                    <path d="M62 27c12 7 32 9 46 4 4-1 8-3 11-5-5 6-11 9-19 11-15 3-30 0-38-10Z" fill="#f5a083" />
                    <path d="M78 15c-3 6-3 12 0 18 M88 13c-3 7-3 15 0 22 M98 13c-2 7-2 15 0 22" stroke="#fbf8f4" strokeWidth="1.6" fill="none" opacity=".55" strokeLinecap="round" />
                    <circle cx="110" cy="21" r="2.6" fill="#0a2e35" /><circle cx="111" cy="20" r=".9" fill="#fff" />
                  </g>
                </svg>
              </span>
            </div>
            <ol className="steps">
            <li><span className="step-n">1</span><strong>Elige tus productos</strong><p>Escoge el corte y la presentación que necesitas.</p></li>
            <li><span className="step-n">2</span><strong>Paga como prefieras</strong><p>En línea con tarjeta, PSE o Nequi, o al recibir.</p></li>
            <li><span className="step-n">3</span><strong>Recíbelo en frío</strong><p>Lo llevamos a tu puerta y sigues tu pedido en tiempo real.</p></li>
            </ol>
          </div>
        </div>
      </section>
      </div>
    </>
  )
}
