import { useRef, useState } from 'react'
import { useSnapshot, useStore } from '../data/hooks.tsx'
import { slugify, money, uid } from '../domain/util.ts'
import type { Presentation, Product } from '../domain/types.ts'
import { Icon } from '../ui/Icon.tsx'
import { Field, Sheet, Spinner, Toggle } from '../ui/kit.tsx'
import { ProductImage } from '../ui/ProductImage.tsx'
import { useToast } from '../ui/toast.tsx'
import { compressImage } from './image.ts'

const MAX_PHOTOS = 5

export function blankProduct(categoryId: string): Product {
  return {
    id: uid(), name: '', slug: '', categoryId, description: '', images: [],
    presentations: [{ id: uid(), label: '', price: 0, cost: 0 }],
    active: true, featured: false, createdAt: new Date().toISOString(),
  }
}

function MoneyInput({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="input-money">
      <input className="input num" inputMode="numeric" aria-label={label} value={value ? value.toLocaleString('es-CO') : ''}
        placeholder="0" onChange={e => onChange(Number(e.target.value.replace(/\D/g, '')) || 0)} />
    </div>
  )
}

export function ProductForm({ initial, isNew, onClose }: { initial: Product; isNew: boolean; onClose: () => void }) {
  const store = useStore()
  const toast = useToast()
  const { catalog } = useSnapshot()
  const [p, setP] = useState<Product>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const set = (patch: Partial<Product>) => setP(x => ({ ...x, ...patch }))
  const setPres = (id: string, patch: Partial<Presentation>) =>
    set({ presentations: p.presentations.map(x => (x.id === id ? { ...x, ...patch } : x)) })

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading(true)
    try {
      const room = MAX_PHOTOS - p.images.length
      const list = await Promise.all([...files].slice(0, room).map(f => compressImage(f)))
      setP(x => ({ ...x, images: [...x.images, ...list] }))
    } catch {
      toast('No se pudo cargar una de las fotos')
    }
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  const moveImage = (i: number, dir: -1 | 1) => {
    const imgs = p.images.slice()
    const j = i + dir
    if (j < 0 || j >= imgs.length) return
    ;[imgs[i], imgs[j]] = [imgs[j], imgs[i]]
    set({ images: imgs })
  }

  const save = async () => {
    const e: Record<string, string> = {}
    if (!p.name.trim()) e.name = 'Escribe el nombre'
    if (!p.categoryId) e.category = 'Elige una categoría'
    if (!p.presentations.length) e.pres = 'Agrega al menos una presentación'
    p.presentations.forEach(x => {
      if (!x.label.trim()) e[`label-${x.id}`] = 'Falta'
      if (x.price <= 0) e[`price-${x.id}`] = 'Falta el precio'
    })
    setErrors(e)
    if (Object.keys(e).length) return

    let slug = slugify(p.name) || p.id
    const taken = (s: string) => catalog.products.some(x => x.slug === s && x.id !== p.id)
    for (let n = 2; taken(slug); n++) slug = `${slugify(p.name)}-${n}`

    setBusy(true)
    try {
      await store.saveProduct({ ...p, name: p.name.trim(), description: p.description.trim(), slug,
        presentations: p.presentations.map(x => ({ ...x, label: x.label.trim() })) })
      toast(isNew ? 'Producto creado' : 'Cambios guardados')
      onClose()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo guardar')
    }
    setBusy(false)
  }

  const remove = async () => {
    await store.deleteProduct(p.id)
    toast('Producto borrado')
    onClose()
  }

  return (
    <Sheet open onClose={onClose} wide title={isNew ? 'Nuevo producto' : 'Editar producto'}
      footer={<>
        {!isNew && (confirmDelete ? (
          <div className="od-confirm">
            <span>¿Borrar para siempre? Si solo se agotó, mejor apágalo.</span>
            <button className="btn btn-danger btn-sm" onClick={remove}>Sí, borrar</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(false)}>No</button>
          </div>
        ) : <button className="btn btn-ghost" onClick={() => setConfirmDelete(true)}><Icon name="trash" size={17} /> Borrar</button>)}
        {!confirmDelete && <button className="btn btn-primary od-next" onClick={save} disabled={busy}>{busy ? <Spinner /> : isNew ? 'Crear producto' : 'Guardar cambios'}</button>}
      </>}>
      <div className="pf">
        <div className="pf-col">
          <Field label="Nombre" error={errors.name}>
            <input className="input" value={p.name} onChange={e => set({ name: e.target.value })} placeholder="Ej. Salmón en filete" />
          </Field>
          <Field label="Categoría" error={errors.category}>
            <select className="select" value={p.categoryId} onChange={e => set({ categoryId: e.target.value })}>
              <option value="">Elige una categoría</option>
              {catalog.categories.slice().sort((a, b) => a.position - b.position).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Descripción" hint="Cuéntale al cliente cómo es y cómo se prepara">
            <textarea className="textarea" value={p.description} onChange={e => set({ description: e.target.value })} />
          </Field>

          <div className="pf-section">
            <div className="pf-section-head">
              <span className="field-label">Presentaciones y precios</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ presentations: [...p.presentations, { id: uid(), label: '', price: 0, cost: 0 }] })}>
                <Icon name="plus" size={16} /> Agregar
              </button>
            </div>
            {errors.pres && <span className="field-msg">{errors.pres}</span>}
            <div className="pres-rows">
              <div className="pres-row pres-row-head faint">
                <span>Presentación</span><span>Precio de venta</span><span>Costo</span><span />
              </div>
              {p.presentations.map(x => (
                <div key={x.id} className="pres-row">
                  <div className={errors[`label-${x.id}`] ? 'field-error' : ''}>
                    <input className="input" aria-label="Presentación" placeholder="500 g" value={x.label} onChange={e => setPres(x.id, { label: e.target.value })} />
                  </div>
                  <div className={errors[`price-${x.id}`] ? 'field-error' : ''}>
                    <MoneyInput label="Precio de venta" value={x.price} onChange={n => setPres(x.id, { price: n })} />
                  </div>
                  <MoneyInput label="Costo" value={x.cost} onChange={n => setPres(x.id, { cost: n })} />
                  <button type="button" className="icon-btn" aria-label="Quitar presentación" disabled={p.presentations.length === 1}
                    onClick={() => set({ presentations: p.presentations.filter(y => y.id !== x.id) })}><Icon name="trash" size={18} /></button>
                  {x.price > 0 && x.cost > 0 && (
                    <span className="pres-margin faint small">Ganas {money(x.price - x.cost)} por unidad, {Math.round(((x.price - x.cost) / x.price) * 100)} %</span>
                  )}
                </div>
              ))}
            </div>
            <span className="field-hint">El costo no lo ve el cliente. Sirve para calcular tu ganancia en los reportes.</span>
          </div>
        </div>

        <div className="pf-col">
          <div className="pf-section">
            <span className="field-label">Fotos</span>
            <div className="pf-photos">
              {p.images.map((src, i) => (
                <div key={i} className="pf-photo">
                  <img src={src} alt="" />
                  {i === 0 && <span className="pf-cover">Portada</span>}
                  <div className="pf-photo-actions">
                    <button type="button" aria-label="Mover a la izquierda" disabled={i === 0} onClick={() => moveImage(i, -1)}><Icon name="left" size={15} /></button>
                    <button type="button" aria-label="Quitar foto" onClick={() => set({ images: p.images.filter((_, j) => j !== i) })}><Icon name="trash" size={15} /></button>
                    <button type="button" aria-label="Mover a la derecha" disabled={i === p.images.length - 1} onClick={() => moveImage(i, 1)}><Icon name="right" size={15} /></button>
                  </div>
                </div>
              ))}
              {p.images.length < MAX_PHOTOS && (
                <button type="button" className="pf-add-photo" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  {uploading ? <Spinner /> : <><Icon name="image" size={24} /><span>Subir fotos</span></>}
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e => addPhotos(e.target.files)} />
            {!p.images.length && (
              <div className="pf-preview">
                <ProductImage product={p} />
                <span className="faint small">Sin fotos se muestra esta ilustración.</span>
              </div>
            )}
          </div>

          <div className="pf-switches">
            <div className="pf-switch">
              <div><strong>Visible en la tienda</strong><span className="faint small">Apágalo cuando se agote, sin borrarlo.</span></div>
              <Toggle label="Visible en la tienda" checked={p.active} onChange={v => set({ active: v })} />
            </div>
            <div className="pf-switch">
              <div><strong>Destacado en la portada</strong><span className="faint small">Aparece en los favoritos del inicio.</span></div>
              <Toggle label="Destacado" checked={p.featured} onChange={v => set({ featured: v })} />
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  )
}
