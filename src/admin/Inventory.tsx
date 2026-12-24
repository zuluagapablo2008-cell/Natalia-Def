import { useEffect, useMemo, useState } from 'react'
import { whatsappLink } from '../brand.ts'
import { useSnapshot, useStore } from '../data/hooks.tsx'
import { KIND_LABEL, LEVEL_LABEL, stockRows, stockValue, suggestedPurchase, type StockLevel } from '../domain/inventory.ts'
import { fmtDateTime, matches, money } from '../domain/util.ts'
import type { Presentation, Product, StockItem, StockMovement } from '../domain/types.ts'
import { Icon, WhatsAppIcon } from '../ui/Icon.tsx'
import { Empty, Field, Sheet, Spinner, Toggle } from '../ui/kit.tsx'
import { HScroll } from '../ui/HScroll.tsx'
import { ProductImage } from '../ui/ProductImage.tsx'
import { useToast } from '../ui/toast.tsx'

type Row = { product: Product; presentation: Presentation; item: StockItem | undefined; level: StockLevel }
type View = 'todos' | 'alerta' | 'ok' | 'sin_control'

const digits = (s: string) => Number(s.replace(/\D/g, '')) || 0

function NumberInput({ value, onChange, label, money: isMoney }: { value: number | ''; onChange: (n: number | '') => void; label: string; money?: boolean }) {
  const input = (
    <input className="input num" inputMode="numeric" aria-label={label} placeholder="0"
      value={value === '' ? '' : isMoney ? value.toLocaleString('es-CO') : String(value)}
      onChange={e => onChange(e.target.value.replace(/\D/g, '') === '' ? '' : digits(e.target.value))} />
  )
  return isMoney ? <div className="input-money">{input}</div> : input
}

function ItemSheet({ row, onClose }: { row: Row; onClose: () => void }) {
  const store = useStore()
  const toast = useToast()
  const { catalog } = useSnapshot()
  const { product, presentation } = row
  const live = catalog.inventory.find(i => i.productId === product.id && i.presentationId === presentation.id)
  const tracked = !!live?.tracked
  const [mode, setMode] = useState<'entrada' | 'ajuste' | null>(tracked ? null : 'entrada')
  const [qty, setQty] = useState<number | ''>('')
  const [cost, setCost] = useState<number | ''>(presentation.cost || '')
  const [updateCost, setUpdateCost] = useState(false)
  const [note, setNote] = useState('')
  const [min, setMin] = useState<number | ''>(live?.minStock ?? catalog.settings.lowStockDefault)
  const [busy, setBusy] = useState(false)
  const [moves, setMoves] = useState<StockMovement[] | null>(null)

  const reloadMoves = () => store.loadMovements(product.id, presentation.id).then(setMoves).catch(() => setMoves([]))
  // Se vuelve a cargar cada vez que cambian las unidades, para ver el movimiento nuevo.
  useEffect(() => { void reloadMoves() }, [live?.stock])

  const run = async (fn: () => Promise<void>, msg: string) => {
    setBusy(true)
    try { await fn(); toast(msg) } catch (e) { toast(e instanceof Error ? e.message : 'No se pudo guardar') }
    setBusy(false)
  }

  const save = () => run(async () => {
    if (qty === '' || (mode === 'entrada' && qty <= 0)) throw new Error('Escribe la cantidad.')
    await store.recordStock(product.id, presentation.id, mode!, qty, note, mode === 'entrada' && cost !== '' ? cost : null)
    if (mode === 'entrada' && updateCost && cost !== '' && cost !== presentation.cost) {
      await store.saveProduct({ ...product, presentations: product.presentations.map(p => (p.id === presentation.id ? { ...p, cost } : p)) })
    }
    setQty(''); setNote(''); setMode(null)
  }, mode === 'entrada' ? 'Entrada registrada' : 'Conteo guardado')

  const saveConfig = (nextTracked: boolean) => run(
    () => store.configureStock(product.id, presentation.id, nextTracked, min === '' ? 0 : min),
    nextTracked ? 'Inventario actualizado' : 'Ya no se controla esta presentación',
  )

  const stock = live?.stock ?? 0

  return (
    <Sheet open onClose={onClose} wide title={<span>{product.name} <span className="faint">{presentation.label}</span></span>}>
      <div className="inv-sheet">
        <div className="inv-top">
          <div className="inv-thumb"><ProductImage product={product} /></div>
          <div className="inv-big">
            <span className="faint small">{tracked ? 'Unidades disponibles' : 'Esta presentación no se controla'}</span>
            <strong className={`num lvl-${row.level}`}>{tracked ? stock : 'Sin control'}</strong>
            {tracked && <span className={`badge badge-lvl-${row.level}`}>{LEVEL_LABEL[row.level]}</span>}
          </div>
        </div>

        {tracked && (
          <div className="inv-actions">
            <button className={`btn ${mode === 'entrada' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode(mode === 'entrada' ? null : 'entrada')}>
              <Icon name="plus" size={17} /> Registrar entrada
            </button>
            <button className={`btn ${mode === 'ajuste' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode(mode === 'ajuste' ? null : 'ajuste')}>
              <Icon name="check" size={17} /> Ajustar conteo
            </button>
          </div>
        )}

        {mode && (
          <div className="inv-form">
            {mode === 'entrada' ? (
              <>
                <p className="faint small">{tracked ? 'Suma las unidades que llegaron a las que ya hay.' : 'Empieza a controlar esta presentación con las unidades que tienes.'}</p>
                <div className="grid-2">
                  <Field label="Unidades que entran"><NumberInput label="Unidades" value={qty} onChange={setQty} /></Field>
                  <Field label="Costo por unidad" hint="Opcional"><NumberInput label="Costo" money value={cost} onChange={setCost} /></Field>
                </div>
                {cost !== '' && cost !== presentation.cost && (
                  <label className="co-check">
                    <input type="checkbox" checked={updateCost} onChange={e => setUpdateCost(e.target.checked)} />
                    <span><strong>Usar este costo para la ganancia</strong><span className="faint small">Hoy está en {money(presentation.cost)}.</span></span>
                  </label>
                )}
              </>
            ) : (
              <>
                <p className="faint small">Escribe cuántas unidades contaste. El inventario queda con ese número exacto.</p>
                <Field label="Unidades contadas"><NumberInput label="Unidades contadas" value={qty} onChange={setQty} /></Field>
              </>
            )}
            <Field label="Nota" hint="Opcional, por ejemplo el proveedor o el motivo">
              <input className="input" value={note} maxLength={200} onChange={e => setNote(e.target.value)} />
            </Field>
            <div><button className="btn btn-accent" disabled={busy || qty === ''} onClick={save}>{busy ? <Spinner /> : 'Guardar'}</button></div>
          </div>
        )}

        <div className="pf-switches">
          <div className="pf-switch">
            <div><strong>Controlar inventario</strong><span className="faint small">Si está apagado, siempre se puede comprar y no se descuenta.</span></div>
            <Toggle label="Controlar inventario" checked={tracked} onChange={v => saveConfig(v)} />
          </div>
          {tracked && (
            <div className="pf-switch">
              <div><strong>Avisar cuando queden</strong><span className="faint small">Aparece en la lista de compras desde este número.</span></div>
              <div className="inv-min">
                <NumberInput label="Mínimo" value={min} onChange={setMin} />
                {min !== (live?.minStock ?? '') && <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => saveConfig(true)}>Guardar</button>}
              </div>
            </div>
          )}
        </div>

        <section className="od-block">
          <h3>Movimientos</h3>
          {moves === null ? <Spinner /> : moves.length === 0 ? <p className="faint">Todavía no hay movimientos.</p> : (
            <ul className="inv-moves">
              {moves.map(m => (
                <li key={m.id}>
                  <span className={`inv-change num ${m.change >= 0 ? 'up' : 'down'}`}>{m.change > 0 ? '+' : ''}{m.change}</span>
                  <div>
                    <strong>{KIND_LABEL[m.kind]}</strong>
                    <span className="faint small">{fmtDateTime(m.createdAt)}{m.note ? ` · ${m.note}` : ''}{m.unitCost != null ? ` · ${money(m.unitCost)} c/u` : ''}</span>
                  </div>
                  <span className="faint small num">Quedan {m.stockAfter}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Sheet>
  )
}

function ShoppingList({ rows, onClose }: { rows: Row[]; onClose: () => void }) {
  const { catalog } = useSnapshot()
  const toast = useToast()
  const list = rows.filter(r => r.level === 'agotado' || r.level === 'bajo')
  const text = [`Lista de compras · ${catalog.settings.storeName}`, '',
    ...list.map(r => `• ${r.product.name} ${r.presentation.label}: comprar ${suggestedPurchase(r.item!)} · hay ${Math.max(r.item!.stock, 0)}`)].join('\n')
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast('Lista copiada') } catch { toast('No se pudo copiar') }
  }
  return (
    <Sheet open onClose={onClose} title="Lista de compras"
      footer={list.length ? <>
        <button className="btn btn-ghost" onClick={copy}>Copiar</button>
        <a className="btn btn-wa od-next" href={whatsappLink(text, catalog.settings.whatsapp)} target="_blank" rel="noreferrer"><WhatsAppIcon size={18} /> Enviar por WhatsApp</a>
      </> : undefined}>
      {list.length ? (
        <>
          <p className="faint small">Lo que está agotado o por acabarse, con lo que conviene comprar para quedar con el doble del mínimo.</p>
          <ul className="inv-list">
            {list.map(r => (
              <li key={`${r.product.id}:${r.presentation.id}`}>
                <div><strong>{r.product.name}</strong><span className="faint small">{r.presentation.label} · hay {Math.max(r.item!.stock, 0)}, avisa en {r.item!.minStock}</span></div>
                <span className="inv-buy num">Comprar {suggestedPurchase(r.item!)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : <Empty icon="check" title="No falta nada" text="Todos los productos que controlas están por encima del mínimo." />}
    </Sheet>
  )
}

export function Inventory() {
  const { catalog } = useSnapshot()
  const [view, setView] = useState<View>('todos')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<{ productId: string; presentationId: string } | null>(null)
  const [showList, setShowList] = useState(false)

  const cats = catalog.categories.slice().sort((a, b) => a.position - b.position)
  const rows = useMemo(() => stockRows(catalog).sort((a, b) => {
    const ca = cats.findIndex(c => c.id === a.product.categoryId), cb = cats.findIndex(c => c.id === b.product.categoryId)
    return ca - cb || a.product.name.localeCompare(b.product.name)
  }), [catalog, cats])

  const count = (v: View) => rows.filter(r => v === 'todos' ? true : v === 'alerta' ? r.level === 'agotado' || r.level === 'bajo' : v === 'ok' ? r.level === 'ok' : r.level === 'sin_control').length
  let list = rows.filter(r => view === 'todos' ? true : view === 'alerta' ? r.level === 'agotado' || r.level === 'bajo' : view === 'ok' ? r.level === 'ok' : r.level === 'sin_control')
  if (q.trim()) list = list.filter(r => matches(`${r.product.name} ${r.presentation.label}`, q))
  const opened = open && rows.find(r => r.product.id === open.productId && r.presentation.id === open.presentationId)
  const out = rows.filter(r => r.level === 'agotado').length
  const low = rows.filter(r => r.level === 'bajo').length

  const views: { id: View; label: string }[] = [
    { id: 'todos', label: 'Todo' }, { id: 'alerta', label: 'Por comprar' }, { id: 'ok', label: 'Disponibles' }, { id: 'sin_control', label: 'Sin controlar' },
  ]

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="display page-title">Inventario</h1>
          <p className="faint">Se descuenta solo cuando un pago se aprueba y vuelve si cancelas el pedido.</p>
        </div>
        <button className="btn btn-accent" onClick={() => setShowList(true)}>
          <Icon name="cart" size={18} /> Lista de compras {out + low > 0 && <span className="inv-pill">{out + low}</span>}
        </button>
      </div>

      <div className="kpis">
        <div className="kpi"><span>Agotados</span><strong className="num">{out}</strong><small className="faint">no se pueden comprar</small></div>
        <div className="kpi"><span>Por acabarse</span><strong className="num">{low}</strong><small className="faint">llegaron al mínimo</small></div>
        <div className="kpi"><span>Controlados</span><strong className="num">{rows.length - count('sin_control')}</strong><small className="faint">de {rows.length} presentaciones</small></div>
        <div className="kpi kpi-hl"><span>Valor del inventario</span><strong className="num">{money(stockValue(catalog))}</strong><small>al costo de cada producto</small></div>
      </div>

      <div className="filters">
        <HScroll className="chips" active={view}>
          {views.map(v => <button key={v.id} className={view === v.id ? 'on' : ''} onClick={() => setView(v.id)}>{v.label} <span>{count(v.id)}</span></button>)}
        </HScroll>
        <label className="search">
          <Icon name="search" size={18} />
          <input placeholder="Buscar producto" value={q} onChange={e => setQ(e.target.value)} />
        </label>
      </div>

      {!list.length ? (
        <Empty icon="box" title={view === 'alerta' ? 'No falta nada' : 'No hay productos aquí'}
          text={view === 'alerta' ? 'Todos los productos que controlas están por encima del mínimo.' : undefined} />
      ) : (
        <ul className="prows">
          {list.map(r => (
            <li key={`${r.product.id}:${r.presentation.id}`} className={`prow ${r.level === 'sin_control' ? 'is-off' : ''}`}>
              <button className="prow-main" onClick={() => setOpen({ productId: r.product.id, presentationId: r.presentation.id })}>
                <div className="prow-img"><ProductImage product={r.product} /></div>
                <div className="prow-info">
                  <strong>{r.product.name}</strong>
                  <span className="faint small">{r.presentation.label}{r.item?.tracked ? ` · avisa en ${r.item.minStock}` : ''}</span>
                </div>
                <div className="inv-cell">
                  {r.item?.tracked ? <strong className={`inv-qty num lvl-${r.level}`}>{r.item.stock}</strong> : null}
                  <span className={`badge badge-lvl-${r.level}`}>{LEVEL_LABEL[r.level]}</span>
                </div>
                <Icon name="right" size={18} className="faint" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {opened && <ItemSheet key={`${opened.product.id}:${opened.presentation.id}`} row={opened} onClose={() => setOpen(null)} />}
      {showList && <ShoppingList rows={rows} onClose={() => setShowList(false)} />}
    </div>
  )
}
