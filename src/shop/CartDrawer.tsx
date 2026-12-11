import { useNavigate } from 'react-router-dom'
import { useCart } from '../data/cart.tsx'
import { useCatalog } from '../data/hooks.tsx'
import { priceLines, subtotalOf } from '../domain/pricing.ts'
import { money } from '../domain/util.ts'
import { Icon } from '../ui/Icon.tsx'
import { Empty, Sheet, Stepper } from '../ui/kit.tsx'
import { ProductImage } from '../ui/ProductImage.tsx'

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
    <Sheet open={cart.open} onClose={() => cart.setOpen(false)} side title={<>Tu carrito <span className="faint">{cart.count || ''}</span></>}
      footer={lines.length ? (
        <div className="cart-foot">
          <div className="cart-sub"><span>Subtotal</span><strong className="num">{money(subtotal)}</strong></div>
          <p className="faint small">El domicilio se calcula según tu zona en el siguiente paso.</p>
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
        <ul className="cart-list">
          {lines.map(l => {
            const product = catalog.products.find(p => p.id === l.productId)!
            return (
              <li key={`${l.productId}:${l.presentationId}`} className="cart-item">
                <div className="cart-thumb"><ProductImage product={product} /></div>
                <div className="cart-info">
                  <strong>{l.name}</strong>
                  <span className="faint">{l.presentation} · {money(l.unit)}</span>
                  <Stepper small min={0} value={l.qty} onChange={v => cart.setQty(l.productId, l.presentationId, v)} />
                </div>
                <strong className="num cart-line-total">{money(l.qty * l.unit)}</strong>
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
      )}
    </Sheet>
  )
}
