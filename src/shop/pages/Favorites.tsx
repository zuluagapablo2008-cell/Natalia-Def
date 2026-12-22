import { Link } from 'react-router-dom'
import { useFavorites } from '../../data/favorites.tsx'
import { useCatalog } from '../../data/hooks.tsx'
import { sellable } from '../../domain/pricing.ts'
import type { Product } from '../../domain/types.ts'
import { Empty } from '../../ui/kit.tsx'
import { ProductCard } from '../ProductCard.tsx'

export function Favorites() {
  const catalog = useCatalog()
  const fav = useFavorites()
  const list = fav.ids.map(id => catalog.products.find(p => p.id === id)).filter((p): p is Product => !!p && sellable(p, catalog))

  return (
    <div className="wrap page-pad">
      <div className="cat-head">
        <div>
          <h1 className="display h-page">Tus <em>favoritos</em></h1>
          <p className="faint">Se guardan en este celular para que los encuentres rápido la próxima vez.</p>
        </div>
      </div>
      {list.length ? (
        <div className="pgrid" data-stagger>{list.map(p => <ProductCard key={p.id} product={p} />)}</div>
      ) : (
        <Empty icon="heart" title="Todavía no tienes favoritos" text="Toca el corazón de un producto para guardarlo aquí."
          action={<Link className="btn btn-primary" to="/tienda">Ver productos</Link>} />
      )}
    </div>
  )
}
