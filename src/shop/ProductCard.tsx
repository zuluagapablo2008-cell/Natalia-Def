import { Link } from 'react-router-dom'
import { useCart } from '../data/cart.tsx'
import { fromPrice } from '../domain/pricing.ts'
import { money } from '../domain/util.ts'
import type { Product } from '../domain/types.ts'
import { Icon } from '../ui/Icon.tsx'
import { ProductImage } from '../ui/ProductImage.tsx'
import { useToast } from '../ui/toast.tsx'

export function ProductCard({ product }: { product: Product }) {
  const cart = useCart()
  const toast = useToast()
  const single = product.presentations.length === 1
  const price = fromPrice(product)

  return (
    <article className="pcard">
      <Link to={`/producto/${product.slug}`} className="pcard-img">
        <ProductImage product={product} />
        {product.featured && <span className="pcard-flag">Favorito</span>}
      </Link>
      <div className="pcard-body">
        <Link to={`/producto/${product.slug}`} className="pcard-name">{product.name}</Link>
        <div className="pcard-pres">{product.presentations.map(p => p.label).join(' · ')}</div>
        <div className="pcard-foot">
          <div className="pcard-price num">
            {!single && <small>Desde</small>}
            {money(price)}
          </div>
          {single ? (
            <button className="pcard-add" aria-label={`Agregar ${product.name} al carrito`}
              onClick={() => { cart.add(product.id, product.presentations[0].id); toast(`${product.name} agregado`) }}>
              <Icon name="plus" size={20} />
            </button>
          ) : (
            <Link className="pcard-add" to={`/producto/${product.slug}`} aria-label={`Elegir presentación de ${product.name}`}>
              <Icon name="right" size={20} />
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
