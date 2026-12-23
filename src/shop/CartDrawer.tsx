import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../data/cart.tsx'
import { useCatalog } from '../data/hooks.tsx'
import { priceLines, subtotalOf } from '../domain/pricing.ts'
import { RECIPES } from '../domain/recipes.ts'
import { money } from '../domain/util.ts'
import { Icon } from '../ui/Icon.tsx'
import { LogoMark } from '../ui/Logo.tsx'
import { Sheet, Stepper } from '../ui/kit.tsx'
import { ProductImage } from '../ui/ProductImage.tsx'
import { FreeDeliveryBar } from './FreeDeliveryBar.tsx'
import { RecipeImage } from './pages/Recipes.tsx'

export function CartDrawer() {
  const cart = useCart()
  const catalog = useCatalog()
  const nav = useNavigate()
  const { lines, missing } = priceLines(cart.items, catalog)
  const subtotal = subtotalOf(lines)
  const min = catalog.settings.minOrder
  const short = Math.max(0, min - subtotal)
  const close = () => cart.setOpen(false)
  const go = () => { close(); nav('/pagar') }

  // Una receta que se puede hacer con algo que ya está en el carrito.
  const inCart = new Set(lines.map(l => l.productId))
  const idea = RECIPES.find(r => inCart.has(r.products[0]?.id)) ?? RECIPES.find(r => r.products.some(p => inCart.has(p.id)))
  const ideaWith = idea && lines.find(l => idea.products.some(p => p.id === l.productId))

  const empty = !lines.length && !missing.length

  return (
    <Sheet open={cart.open} onClose={close} side className="sheet-cart"
      title={
        <div className="cd-head">
          <span className="cd-badge">
            <Icon name="cart" size={22} />
            {cart.count > 0 && <b key={cart.count}>{cart.count}</b>}
          </span>
          <span className="cd-titles">
            <span className="cd-title">Tu <em>carrito</em></span>
            <span className="cd-sub">{empty ? 'Todavía está vacío' : `${cart.count} ${cart.count === 1 ? 'producto listo' : 'productos listos'} para tu cocina`}</span>
          </span>
        </div>
      }
      footer={lines.length ? (
        <div className="cart-foot">
          {catalog.settings.freeDeliveryFrom > 0
            ? <FreeDeliveryBar subtotal={subtotal} />
            : (
              <ul className="cd-perks">
                <li><Icon name="snow" size={15} /> Llega en frío</li>
                <li><Icon name="box" size={15} /> Empacado al vacío</li>
                <li><Icon name="shield" size={15} /> Pago seguro</li>
              </ul>
            )}
          <div className="cart-sub">
            <div><span>Subtotal</span><small>El domicilio se suma según tu zona</small></div>
            <strong className="num" key={subtotal}>{money(subtotal)}</strong>
          </div>
          {short > 0 && <p className="cart-min">Te faltan <strong>{money(short)}</strong> para el pedido mínimo de {money(min)}.</p>}
          <button className="btn btn-accent btn-lg btn-block cd-go" disabled={short > 0 || !catalog.settings.open} onClick={go}>
            Continuar al pago <Icon name="right" size={18} />
          </button>
          <button className="cd-more" onClick={close}>Seguir comprando</button>
        </div>
      ) : undefined}>
      {empty ? (
        <div className="cd-empty">
          <div className="cd-empty-art"><LogoMark size={86} /></div>
          <h3 className="display">Tu carrito está <em>esperando</em></h3>
          <p>Elige tus productos del mar y aquí los vas a ver listos para pedir.</p>
          <div className="cd-cats">
            {catalog.categories.filter(c => catalog.products.some(p => p.categoryId === c.id && p.active)).slice(0, 4).map(c => (
              <Link key={c.id} to={`/categoria/${c.slug}`} onClick={close}>{c.name}</Link>
            ))}
          </div>
          <button className="btn btn-primary" onClick={() => { close(); nav('/tienda') }}>Ver todos los productos</button>
        </div>
      ) : (
        <>
          <ul className="cart-list" data-stagger>
            {lines.map(l => {
              const product = catalog.products.find(p => p.id === l.productId)!
              return (
                <li key={`${l.productId}:${l.presentationId}`} className="cart-item">
                  <Link to={`/producto/${product.slug}`} className="cart-thumb" onClick={close}><ProductImage product={product} /></Link>
                  <div className="cart-info">
                    <Link to={`/producto/${product.slug}`} className="cart-name" onClick={close}>{l.name}</Link>
                    <span className="cart-pres"><span className="cd-chip">{l.presentation}</span> <span className="num">{money(l.unit)} c/u</span></span>
                    <div className="cart-row">
                      <Stepper small min={0} value={l.qty} onChange={v => cart.setQty(l.productId, l.presentationId, v)} />
                      <strong className="num cart-line-total" key={l.qty}>{money(l.qty * l.unit)}</strong>
                    </div>
                  </div>
                </li>
              )
            })}
            {missing.map(m => (
              <li key={`${m.productId}:${m.presentationId}`} className="cart-item cart-missing">
                <div className="cart-info">
                  <strong>{catalog.products.find(p => p.id === m.productId)?.name ?? 'Un producto'} ya no está disponible</strong>
                  <span className="faint">Se agotó o lo retiramos. Quítalo para continuar.</span>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => cart.remove(m.productId, m.presentationId)}>Quitar</button>
              </li>
            ))}
          </ul>
          {idea && ideaWith && (
            <Link to={`/recetas/${idea.slug}`} className="cd-idea" onClick={close}>
              <span className="cd-idea-img"><RecipeImage recipe={idea} /></span>
              <span className="cd-idea-text">
                <small>Idea para cocinar</small>
                <strong>{idea.title}</strong>
                <span>Con tu {ideaWith.name.toLowerCase()} · {idea.minutes} min</span>
              </span>
              <Icon name="right" size={18} />
            </Link>
          )}
        </>
      )}
    </Sheet>
  )
}
