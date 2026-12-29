import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCatalog } from '../../data/hooks.tsx'
import { fromPrice, sellable } from '../../domain/pricing.ts'
import { matches } from '../../domain/util.ts'
import { Empty } from '../../ui/kit.tsx'
import { ProductCard } from '../ProductCard.tsx'

type Sort = 'destacados' | 'menor' | 'mayor' | 'nombre'

export function Catalog() {
  const catalog = useCatalog()
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const categories = catalog.categories
    .filter(c => catalog.products.some(p => p.categoryId === c.id && sellable(p, catalog)))
    .sort((a, b) => a.position - b.position)
  const q = params.get('q') ?? ''
  const [sort, setSort] = useState<Sort>('destacados')

  const category = slug ? catalog.categories.find(c => c.slug === slug) : null
  let list = catalog.products.filter(p => sellable(p, catalog))
  if (category) list = list.filter(p => p.categoryId === category.id)
  if (q) list = list.filter(p => matches(`${p.name} ${p.description}`, q))
  list = list.slice().sort((a, b) =>
    sort === 'menor' ? fromPrice(a) - fromPrice(b)
      : sort === 'mayor' ? fromPrice(b) - fromPrice(a)
        : sort === 'nombre' ? a.name.localeCompare(b.name)
          : Number(b.featured) - Number(a.featured))

  if (slug && !category) {
    return (
      <div className="wrap page-pad">
        <Empty icon="tag" title="Esta categoría no existe" action={<Link className="btn btn-primary" to="/tienda">Ver todo</Link>} />
      </div>
    )
  }

  const title = q ? `Resultados para “${q}”` : category?.name ?? 'Todos los productos'

  return (
    <div className="wrap page-pad">
      <div className="cat-head">
        <div>
          <h1 className="display h-page">{title}</h1>
          <p className="faint">{list.length} {list.length === 1 ? 'producto' : 'productos'}</p>
        </div>
        <div className="cat-tools">
        <label className="sort">
          <span className="faint">Categoría</span>
          <select className="select" value={category?.slug ?? ''} aria-label="Categoría"
            onChange={e => navigate(e.target.value === 'recetas' ? '/recetas' : e.target.value ? `/categoria/${e.target.value}` : '/tienda')}>
            <option value="">Todas</option>
            {categories.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}
            <option value="recetas">Recetas</option>
          </select>
        </label>
        <label className="sort">
          <span className="faint">Ordenar</span>
          <select className="select" value={sort} onChange={e => setSort(e.target.value as Sort)}>
            <option value="destacados">Destacados</option>
            <option value="menor">Menor precio</option>
            <option value="mayor">Mayor precio</option>
            <option value="nombre">Nombre</option>
          </select>
        </label>
        </div>
      </div>
      {list.length ? (
        <div className="pgrid" data-stagger key={`${slug ?? ""}|${q}|${sort}`}>{list.map(p => <ProductCard key={p.id} product={p} />)}</div>
      ) : (
        <Empty icon="search" title="No encontramos productos" text="Prueba con otra palabra o revisa todas las categorías."
          action={<button className="btn btn-primary" onClick={() => setParams({})}>Ver todo</button>} />
      )}
    </div>
  )
}
