import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCart } from '../../data/cart.tsx'
import { useCatalog } from '../../data/hooks.tsx'
import { isSoldOut } from '../../domain/inventory.ts'
import { hasPrice, sellable } from '../../domain/pricing.ts'
import { money } from '../../domain/util.ts'
import { Icon } from '../../ui/Icon.tsx'
import { Empty, Stepper } from '../../ui/kit.tsx'
import { ProductImage } from '../../ui/ProductImage.tsx'
import { HeartButton } from '../../ui/Heart.tsx'
import { flyToCart, usePassed, useTween } from '../../ui/motion.tsx'
import { recipesWith } from '../../domain/recipes.ts'
import { ProductCard } from '../ProductCard.tsx'
import { RecipeCard } from './Recipes.tsx'

/** Precio que se desliza al nuevo valor cuando cambia la cantidad o la presentación. */
function TweenMoney({ value }: { value: number }) {
  return <>{money(useTween(value, 350))}</>
}

export function ProductPage() {
  const catalog = useCatalog()
  const cart = useCart()
  const { slug } = useParams()
  const product = catalog.products.find(p => p.slug === slug)
  const [presId, setPresId] = useState<string | null>(null)
  const [qty, setQty] = useState(1)
  const [img, setImg] = useState(0)
  const [buyRef, passed] = usePassed<HTMLDivElement>()

  if (!product || !sellable(product, catalog)) {
    return (
      <div className="wrap page-pad">
        <Empty icon="box" title="Este producto no está disponible" text="Puede que se haya agotado por hoy."
          action={<Link className="btn btn-primary" to="/tienda">Ver otros productos</Link>} />
      </div>
    )
  }

  const out = (id: string) => isSoldOut(catalog, product.id, id)
  const pres = product.presentations.find(p => p.id === presId) ?? product.presentations.find(p => !out(p.id)) ?? product.presentations[0]
  const presOut = out(pres.id)
  const priced = hasPrice(pres)
  const canAdd = catalog.settings.open && !presOut && priced
  const category = catalog.categories.find(c => c.id === product.categoryId)
  const related = catalog.products.filter(p => p.id !== product.id && p.categoryId === product.categoryId && sellable(p, catalog)).slice(0, 4)
  const photos = Math.max(1, product.images.length)
  const recipes = recipesWith(product.id).slice(0, 3)

  const add = () => {
    cart.add(product.id, pres.id, qty)
    setQty(1)
    void flyToCart(document.querySelector('.pd-main')).then(() => cart.setOpen(true))
  }

  return (
    <div className="wrap page-pad">
      <nav className="crumbs" aria-label="Ruta">
        <Link to="/">Inicio</Link><Icon name="right" size={14} />
        {category && <><Link to={`/categoria/${category.slug}`}>{category.name}</Link><Icon name="right" size={14} /></>}
        <span>{product.name}</span>
      </nav>
      <div className="pd">
        <div className="pd-gallery">
          <div className="pd-main"><ProductImage product={product} index={img} /></div>
          {photos > 1 && (
            <div className="pd-thumbs">
              {product.images.map((_, i) => (
                <button key={i} className={i === img ? 'on' : ''} onClick={() => setImg(i)} aria-label={`Foto ${i + 1}`}>
                  <ProductImage product={product} index={i} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="pd-info">
          {category && <span className="eyebrow">{category.name}</span>}
          <div className="pd-title-row">
            <h1 className="display pd-title">{product.name}</h1>
            <HeartButton productId={product.id} name={product.name} className="pd-heart" />
          </div>
          {priced ? <div className="pd-price num">{money(pres.price)}</div> : <div className="pd-price pd-soon">Precio por confirmar</div>}
          <p className="pd-desc">{product.description}</p>

          {product.presentations.length > 1 && (
            <div className="pd-block">
              <span className="field-label">Presentación</span>
              <div className="pres-list" role="radiogroup" aria-label="Presentación">
                {product.presentations.map(p => (
                  <button key={p.id} role="radio" aria-checked={p.id === pres.id} className={`pres ${p.id === pres.id ? 'on' : ''} ${out(p.id) ? 'is-out' : ''}`} onClick={() => setPresId(p.id)}>
                    <strong>{p.label}</strong>
                    <span className="num">{out(p.id) ? 'Agotado' : hasPrice(p) ? money(p.price) : 'Por confirmar'}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pd-buy" ref={buyRef}>
            <Stepper value={qty} onChange={v => setQty(Math.max(1, v))} />
            <button className="btn btn-accent btn-lg pd-add" onClick={add} disabled={!canAdd}>
              {presOut ? 'Agotado' : !priced ? 'Muy pronto' : <><Icon name="cart" size={19} /> Agregar · <span className="num"><TweenMoney value={pres.price * qty} /></span></>}
            </button>
          </div>
          {presOut && <p className="pd-out">Esta presentación se agotó. Escríbenos por WhatsApp para saber cuándo vuelve.</p>}
          {!presOut && !priced && <p className="pd-note">Estamos confirmando el precio. Escríbenos por WhatsApp y te lo damos de una vez.</p>}
          {!catalog.settings.open && <p className="faint">La tienda no está recibiendo pedidos en este momento.</p>}

          <ul className="pd-perks">
            <li><Icon name="snow" size={18} /><span><strong>Cadena de frío</strong> desde nuestra bodega hasta tu puerta.</span></li>
            <li><Icon name="truck" size={18} /><span><strong>Domicilio por zona</strong> calculado al pagar.</span></li>
            <li><Icon name="shield" size={18} /><span><strong>Pago seguro</strong> con tarjeta, PSE o Nequi.</span></li>
          </ul>
        </div>
      </div>

      {recipes.length > 0 && (
        <section className="section">
          <div className="sec-head"><h2 className="display h-sec">Recetas con este producto</h2><Link to="/recetas" className="link">Ver recetas</Link></div>
          <div className="rgrid">{recipes.map(r => <RecipeCard key={r.slug} recipe={r} />)}</div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section">
          <div className="sec-head"><h2 className="display h-sec">También te puede gustar</h2></div>
          <div className="pgrid">{related.map(p => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <div className={`pd-sticky ${passed ? 'show' : ''}`} aria-hidden={!passed || undefined}>
        <div className="pd-sticky-img"><ProductImage product={product} /></div>
        <div>
          <span className="faint small"><span className="pd-sticky-name">{product.name} · </span>{pres.label}</span>
          <strong className="num">{priced ? money(pres.price * qty) : 'Por confirmar'}</strong>
        </div>
        <button className="btn btn-accent" onClick={add} disabled={!canAdd}>{presOut ? 'Agotado' : !priced ? 'Muy pronto' : 'Agregar al carrito'}</button>
      </div>
    </div>
  )
}
