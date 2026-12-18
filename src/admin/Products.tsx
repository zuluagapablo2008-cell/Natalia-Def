import { useState } from 'react'
import { useSnapshot, useStore } from '../data/hooks.tsx'
import { fromPrice } from '../domain/pricing.ts'
import { matches, money, slugify, uid } from '../domain/util.ts'
import type { Category, Product } from '../domain/types.ts'
import { Icon } from '../ui/Icon.tsx'
import { Empty, Field, Sheet, Toggle } from '../ui/kit.tsx'
import { ProductImage } from '../ui/ProductImage.tsx'
import { useToast } from '../ui/toast.tsx'
import { blankProduct, ProductForm } from './ProductForm.tsx'

function Categories() {
  const store = useStore()
  const toast = useToast()
  const { catalog } = useSnapshot()
  const cats = catalog.categories.slice().sort((a, b) => a.position - b.position)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')

  const open = (c: Category | null) => { setEditing(c ?? { id: uid(), name: '', slug: '', position: cats.length + 1 }); setName(c?.name ?? '') }

  const save = async () => {
    if (!editing || !name.trim()) return
    let slug = slugify(name)
    for (let n = 2; catalog.categories.some(c => c.slug === slug && c.id !== editing.id); n++) slug = `${slugify(name)}-${n}`
    await store.saveCategory({ ...editing, name: name.trim(), slug })
    toast('Categoría guardada')
    setEditing(null)
  }

  const remove = async (id: string) => {
    try { await store.deleteCategory(id); toast('Categoría borrada'); setEditing(null) } catch (e) { toast(e instanceof Error ? e.message : 'No se pudo borrar') }
  }

  const move = (i: number, dir: -1 | 1) => {
    const ids = cats.map(c => c.id)
    const j = i + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    store.reorderCategories(ids)
  }

  return (
    <>
      <div className="panel">
        <div className="panel-head">
          <p className="faint">El orden de aquí es el orden en que aparecen en la tienda.</p>
          <button className="btn btn-primary btn-sm" onClick={() => open(null)}><Icon name="plus" size={16} /> Nueva categoría</button>
        </div>
        <ul className="rows">
          {cats.map((c, i) => {
            const n = catalog.products.filter(p => p.categoryId === c.id).length
            return (
              <li key={c.id} className="row">
                <div className="row-order">
                  <button className="icon-btn" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" size={17} /></button>
                  <button className="icon-btn" aria-label="Bajar" disabled={i === cats.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={17} /></button>
                </div>
                <div className="row-main"><strong>{c.name}</strong><span className="faint small">{n} {n === 1 ? 'producto' : 'productos'}</span></div>
                <button className="btn btn-ghost btn-sm" onClick={() => open(c)}><Icon name="edit" size={15} /> Editar</button>
              </li>
            )
          })}
        </ul>
      </div>
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing && catalog.categories.some(c => c.id === editing.id) ? 'Editar categoría' : 'Nueva categoría'}
        footer={<>
          {editing && catalog.categories.some(c => c.id === editing.id) && <button className="btn btn-ghost" onClick={() => remove(editing.id)}><Icon name="trash" size={17} /> Borrar</button>}
          <button className="btn btn-primary od-next" onClick={save} disabled={!name.trim()}>Guardar</button>
        </>}>
        <Field label="Nombre"><input className="input" autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save() }} placeholder="Ej. Mariscos" /></Field>
      </Sheet>
    </>
  )
}

export function Products() {
  const store = useStore()
  const toast = useToast()
  const { catalog } = useSnapshot()
  const [tab, setTab] = useState<'productos' | 'categorias'>('productos')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [show, setShow] = useState<'todos' | 'visibles' | 'apagados'>('todos')
  const [editing, setEditing] = useState<{ product: Product; isNew: boolean } | null>(null)

  const cats = catalog.categories.slice().sort((a, b) => a.position - b.position)
  let list = catalog.products.slice()
  if (cat) list = list.filter(p => p.categoryId === cat)
  if (show !== 'todos') list = list.filter(p => (show === 'visibles' ? p.active : !p.active))
  if (q.trim()) list = list.filter(p => matches(p.name, q))
  list.sort((a, b) => {
    const ca = cats.findIndex(c => c.id === a.categoryId), cb = cats.findIndex(c => c.id === b.categoryId)
    return ca - cb || a.name.localeCompare(b.name)
  })
  const off = catalog.products.filter(p => !p.active).length

  const toggle = async (p: Product, v: boolean) => {
    await store.setProductActive(p.id, v)
    toast(v ? `${p.name} visible en la tienda` : `${p.name} oculto de la tienda`)
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="display page-title">Productos</h1>
          <p className="faint">{catalog.products.length} productos{off ? `, ${off} apagados` : ''}</p>
        </div>
        {tab === 'productos' && (
          <button className="btn btn-accent" onClick={() => setEditing({ product: blankProduct(cat || cats[0]?.id || ''), isNew: true })}>
            <Icon name="plus" size={18} /> Nuevo producto
          </button>
        )}
      </div>

      <div className="seg">
        <button className={tab === 'productos' ? 'on' : ''} onClick={() => setTab('productos')}>Productos</button>
        <button className={tab === 'categorias' ? 'on' : ''} onClick={() => setTab('categorias')}>Categorías</button>
      </div>

      {tab === 'categorias' ? <Categories /> : (
        <>
          <div className="filters">
            <label className="search">
              <Icon name="search" size={18} />
              <input placeholder="Buscar producto" value={q} onChange={e => setQ(e.target.value)} />
            </label>
            <select className="select" value={cat} onChange={e => setCat(e.target.value)} aria-label="Categoría">
              <option value="">Todas las categorías</option>
              {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="select" value={show} onChange={e => setShow(e.target.value as typeof show)} aria-label="Visibilidad">
              <option value="todos">Visibles y apagados</option>
              <option value="visibles">Solo visibles</option>
              <option value="apagados">Solo apagados</option>
            </select>
          </div>

          {!list.length ? (
            <Empty icon="tag" title="No hay productos aquí" text="Crea tu primer producto con su foto, presentaciones y precio."
              action={<button className="btn btn-primary" onClick={() => setEditing({ product: blankProduct(cat || cats[0]?.id || ''), isNew: true })}>Nuevo producto</button>} />
          ) : (
            <ul className="prows">
              {list.map(p => {
                const c = catalog.categories.find(x => x.id === p.categoryId)
                return (
                  <li key={p.id} className={`prow ${p.active ? '' : 'is-off'}`}>
                    <button className="prow-main" onClick={() => setEditing({ product: p, isNew: false })}>
                      <div className="prow-img"><ProductImage product={p} /></div>
                      <div className="prow-info">
                        <strong>{p.name} {p.featured && <Icon name="star" size={14} className="prow-star" />}</strong>
                        <span className="faint small">{c?.name ?? 'Sin categoría'} · {p.presentations.map(x => x.label).join(', ')}</span>
                      </div>
                      <span className="prow-price num">{fromPrice(p) > 0 ? `${p.presentations.length > 1 ? 'Desde ' : ''}${money(fromPrice(p))}` : 'Sin precio'}</span>
                    </button>
                    <div className="prow-toggle">
                      <span className="faint small">{p.active ? 'Visible' : 'Apagado'}</span>
                      <Toggle label={`Mostrar ${p.name} en la tienda`} checked={p.active} onChange={v => toggle(p, v)} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {editing && <ProductForm key={editing.product.id} initial={editing.product} isNew={editing.isNew} onClose={() => setEditing(null)} />}
    </div>
  )
}
