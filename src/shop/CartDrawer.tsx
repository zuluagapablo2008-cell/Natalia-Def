import { useNavigate } from 'react-router-dom'
import { useCart } from '../data/cart.tsx'
import { useCatalog } from '../data/hooks.tsx'
import { priceLines, subtotalOf } from '../domain/pricing.ts'
import { money } from '../domain/util.ts'
import { Icon } from '../ui/Icon.tsx'
import { Empty, Sheet, Stepper } from '../ui/kit.tsx'
import { ProductImage } from '../ui/ProductImage.tsx'
import { FreeDeliveryBar } from './FreeDeliveryBar.tsx'

export function CartDrawer() {
  const cart = useCart()
  const catalog = useCatalog()
  const nav = useNavigate()
  const { lines, missing } = priceLines(cart.items, catalog)
  const subtotal = subtotalOf(lines)
  const min = catalog.settings.minOrder
  const short = Math.max(0, min - subtotal)

  const go = () => { cart.setOpen(false); nav('/pagar') }

  return (
    <Sheet open={cart.open} onClose={() => cart.setOpen(false)} side title={<>Tu <em>carrito</em> {cart.count > 0 && <span className="cart-n" key={cart.count}>{cart.count}</span>}</>}
      footer={lines.length ? (
        <div className="cart-foot">
          <div className="cart-sub">
            <div><span>Subtotal</span><small>El domicilio se suma según tu zona</small></div>
            <strong className="num">{money(subtotal)}</strong>
          </div>
          {short > 0 && <p className="cart-min">Te faltan <strong>{money(short)}</strong> para el pedido mínimo de {money(min)}.</p>}
          <button className="btn btn-accent btn-lg btn-block" disabled={short > 0 || !catalog.settings.open} onClick={go}>
            Continuar al pago <Icon name="right" size={18} />
          </button>
        </div>
      ) : undefined}>
      {!lines.length && !missing.length ? (
        <Empty icon="cart" title="Tu carrito está vacío" text="Agrega productos y aquí verás el resumen de tu pedido."
          action={<button className="btn btn-primary" onClick={() => { cart.setOpen(false); nav('/tienda') }}>Ver productos</button>} />
      ) : (
        <>
        <FreeDeliveryBar subtotal={subtotal} />
        <ul className="cart-list" data-stagger>
          {lines.map(l => {
            const product = catalog.products.find(p => p.id === l.productId)!
            return (
              <li key={`${l.productId}:${l.presentationId}`} className="cart-item">
                <div className="cart-thumb"><ProductImage product={product} /></div>
                <div className="cart-info">
                  <strong>{l.name}</strong>
                  <span className="cart-pres">{l.presentation} · <span className="num">{money(l.unit)}</span></span>
                  <div className="cart-row">
                    <Stepper small min={0} value={l.qty} onChange={v => cart.setQty(l.productId, l.presentationId, v)} />
                    <strong className="num cart-line-total">{money(l.qty * l.unit)}</strong>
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
        </>
      )}
    </Sheet>
  )
}
