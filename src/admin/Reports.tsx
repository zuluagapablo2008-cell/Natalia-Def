import { useMemo, useState } from 'react'
import { useSnapshot } from '../data/hooks.tsx'
import { buildReport, type Report } from '../domain/report.ts'
import { isoDay, money } from '../domain/util.ts'
import { Icon } from '../ui/Icon.tsx'
import { Empty, Spinner } from '../ui/kit.tsx'
import { HScroll } from '../ui/HScroll.tsx'
import { useToast } from '../ui/toast.tsx'
import { downloadBlob, reportWorkbook } from './excel.ts'

type Preset = 'hoy' | '7' | '30' | 'mes' | 'rango'

/** Rango del periodo. step 0 es el actual, 1 el anterior y así hacia atrás. */
function presetRange(p: Preset, step = 0): [string, string] {
  const now = new Date()
  const back = (n: number) => { const d = new Date(now); d.setDate(d.getDate() - n); return isoDay(d) }
  switch (p) {
    case 'hoy': return [back(step), back(step)]
    case '7': return [back(6 + 7 * step), back(7 * step)]
    case '30': return [back(29 + 30 * step), back(30 * step)]
    case 'mes': {
      const first = new Date(now.getFullYear(), now.getMonth() - step, 1)
      const last = step === 0 ? now : new Date(now.getFullYear(), now.getMonth() - step + 1, 0)
      return [isoDay(first), isoDay(last)]
    }
    default: return [back(6), back(0)]
  }
}

/** El mismo número de días justo antes del rango, para comparar. */
function previousRange(from: string, to: string): [string, string] {
  const a = new Date(from + 'T12:00:00'), b = new Date(to + 'T12:00:00')
  const days = Math.round((b.getTime() - a.getTime()) / 86400000) + 1
  const end = new Date(a); end.setDate(end.getDate() - 1)
  const start = new Date(end); start.setDate(start.getDate() - days + 1)
  return [isoDay(start), isoDay(end)]
}

function rangeLabel(p: Preset, step: number, from: string, to: string) {
  const d = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso + 'T12:00:00').toLocaleDateString('es-CO', o)
  if (p === 'hoy') return step === 0 ? 'Hoy' : step === 1 ? 'Ayer' : d(from, { weekday: 'long', day: 'numeric', month: 'long' })
  if (p === 'mes') { const m = d(from, { month: 'long', year: 'numeric' }); return m[0].toUpperCase() + m.slice(1) }
  if (from === to) return d(from, { day: 'numeric', month: 'long' })
  const sameMonth = from.slice(0, 7) === to.slice(0, 7)
  return `${sameMonth ? Number(from.slice(8)) : shortDay(from)} – ${shortDay(to)} ${to.slice(0, 4)}`
}

/** Cambio frente al periodo anterior: ▲ 12 % en verde, ▼ 5 % en rojo. */
function Delta({ now, before, light }: { now: number; before: number; light?: boolean }) {
  if (!before && !now) return null
  if (!before) return <span className={`delta up ${light ? 'light' : ''}`}>Nuevo</span>
  const pct = Math.round(((now - before) / before) * 100)
  if (pct === 0) return <span className={`delta ${light ? 'light' : ''}`}>Igual</span>
  return <span className={`delta ${pct > 0 ? 'up' : 'down'} ${light ? 'light' : ''}`}>{pct > 0 ? '▲' : '▼'} {Math.abs(pct)} %</span>
}

/** Lista con barras: cada fila muestra su parte del total. */
function Bars({ rows }: { rows: { key: string; label: string; sub: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  return (
    <ul className="bars">
      {rows.map(r => (
        <li key={r.key}>
          <div className="bars-top"><strong>{r.label}</strong><span className="num">{money(r.value)}</span></div>
          <div className="bars-track"><span style={{ width: `${(r.value / max) * 100}%` }} /></div>
          <span className="faint small">{r.sub}</span>
        </li>
      ))}
    </ul>
  )
}

/** $1,2 M o $450 mil, para los ejes de la gráfica. */
function short(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`
  if (n >= 1000) return `$${Math.round(n / 1000)} mil`
  return `$${n}`
}

function niceMax(v: number) {
  if (v <= 0) return 100000
  const p = 10 ** Math.floor(Math.log10(v))
  const steps = [1, 2, 2.5, 5, 10]
  return (steps.find(s => s * p >= v) ?? 10) * p
}

/** "25 nov", sin el "de" que agrega el formato de Colombia. */
const shortDay = (iso: string) => {
  const d = new Date(iso + 'T12:00:00')
  return `${d.getDate()} ${d.toLocaleDateString('es-CO', { month: 'short' }).replace('.', '')}`
}
const dayLabel = (iso: string, long = false) =>
  long ? new Date(iso + 'T12:00:00').toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }) : shortDay(iso)

function SalesChart({ r }: { r: Report }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = niceMax(Math.max(...r.byDay.map(d => d.sales)))
  const ticks = [max, max / 2, 0]
  // Pocas etiquetas en el eje para que no se monten en el celular.
  const every = r.byDay.length > 7 ? Math.ceil(r.byDay.length / 5) : 1
  const h = hover !== null ? r.byDay[hover] : null

  return (
    <div className="chart">
      <div className="chart-plot">
        <div className="chart-y" aria-hidden="true">
          {ticks.map(t => <span key={t}>{short(t)}</span>)}
        </div>
        <div className="chart-area" onMouseLeave={() => setHover(null)}>
          {ticks.map((t, i) => <div key={t} className={`chart-grid ${i === ticks.length - 1 ? 'base' : ''}`} style={{ bottom: `${(t / max) * 100}%` }} />)}
          <div className="chart-bars" role="img" aria-label="Ventas por día">
            {r.byDay.map((d, i) => (
              <button key={d.day} className={`chart-col ${hover === i ? 'on' : ''}`}
                onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
                aria-label={`${dayLabel(d.day, true)}: ${money(d.sales)} en ${d.count} pedidos`}>
                <span className="chart-bar" style={{ height: `${(d.sales / max) * 100}%` }} />
              </button>
            ))}
          </div>
          {h && hover !== null && (
            <div className="chart-tip" style={{ left: `${((hover + 0.5) / r.byDay.length) * 100}%` }}>
              <span className="faint small">{dayLabel(h.day, true)}</span>
              <strong className="num">{money(h.sales)}</strong>
              <span className="faint small">{h.count} {h.count === 1 ? 'pedido' : 'pedidos'}</span>
            </div>
          )}
        </div>
      </div>
      <div className="chart-x" aria-hidden="true">
        {r.byDay.map((d, i) => (
          <span key={d.day}>{i % every === 0 ? dayLabel(d.day) : ''}</span>
        ))}
      </div>
    </div>
  )
}

export function Reports() {
  const { orders } = useSnapshot()
  const toast = useToast()
  const [preset, setPresetRaw] = useState<Preset>('7')
  const [step, setStep] = useState(0)
  const [custom, setCustom] = useState<[string, string]>(presetRange('7'))
  const [busy, setBusy] = useState(false)
  const [allProducts, setAllProducts] = useState(false)
  const setPreset = (p: Preset) => { setPresetRaw(p); setStep(0) }
  const [from, to] = preset === 'rango' ? custom : presetRange(preset, step)
  const r = useMemo(() => buildReport(orders, from, to), [orders, from, to])
  const [pFrom, pTo] = previousRange(from, to)
  const prev = useMemo(() => buildReport(orders, pFrom, pTo), [orders, pFrom, pTo])
  const products = allProducts ? r.byProduct : r.byProduct.slice(0, 8)
  const days = Math.round((new Date(to + 'T12:00:00').getTime() - new Date(from + 'T12:00:00').getTime()) / 86400000) + 1

  const download = async () => {
    setBusy(true)
    try {
      downloadBlob(await reportWorkbook(r, from, to), `reporte-ventas-${from}-a-${to}.xlsx`)
    } catch {
      toast('No se pudo crear el Excel')
    }
    setBusy(false)
  }

  const presets: { id: Preset; label: string }[] = [
    { id: 'hoy', label: 'Hoy' }, { id: '7', label: '7 días' }, { id: '30', label: '30 días' }, { id: 'mes', label: 'Este mes' }, { id: 'rango', label: 'Fechas' },
  ]

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="display page-title">Reportes</h1>
          <p className="faint">Solo cuenta pedidos pagados y no cancelados.</p>
        </div>
        <button className="btn btn-primary" onClick={download} disabled={busy || !r.count}>
          {busy ? <Spinner /> : <><Icon name="download" size={18} /> Descargar Excel</>}
        </button>
      </div>

      <div className="filters">
        <HScroll className="chips" active={preset}>
          {presets.map(p => <button key={p.id} className={preset === p.id ? 'on' : ''} onClick={() => setPreset(p.id)}>{p.label}</button>)}
        </HScroll>
        {preset !== 'rango' && (
          <div className="period-nav">
            <button className="icon-btn" onClick={() => setStep(s => s + 1)} aria-label="Periodo anterior"><Icon name="left" size={18} /></button>
            <span>{rangeLabel(preset, step, from, to)}</span>
            <button className="icon-btn" onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0} aria-label="Periodo siguiente"><Icon name="right" size={18} /></button>
          </div>
        )}
        {preset === 'rango' && (
          <div className="date-range">
            <input className="input" type="date" value={custom[0]} max={custom[1]} onChange={e => setCustom([e.target.value, custom[1]])} aria-label="Desde" />
            <span className="faint">a</span>
            <input className="input" type="date" value={custom[1]} min={custom[0]} onChange={e => setCustom([custom[0], e.target.value])} aria-label="Hasta" />
          </div>
        )}
      </div>

      <div className="kpis">
        <div className="kpi"><span>Ventas <Delta now={r.sales} before={prev.sales} /></span><strong className="num">{money(r.sales)}</strong><small className="faint">más {money(r.delivery)} de domicilios</small></div>
        <div className="kpi"><span>Pedidos <Delta now={r.count} before={prev.count} /></span><strong className="num">{r.count}</strong><small className="faint">ticket promedio {money(r.avgTicket)}</small></div>
        <div className="kpi"><span>Costo de productos</span><strong className="num">{money(r.cost)}</strong><small className="faint">según el costo de cada presentación</small></div>
        <div className="kpi kpi-hl"><span>Ganancia <Delta light now={r.profit} before={prev.profit} /></span><strong className="num">{money(r.profit)}</strong><small>margen de {Math.round(r.margin * 100)} %</small></div>
      </div>
      <p className="faint small kpi-note">{days === 1 ? 'Las flechas comparan con el día anterior.' : `Las flechas comparan con los ${days} días anteriores.`}</p>

      {!r.count ? (
        <section className="panel"><Empty icon="chart" title="Sin ventas en este periodo" text="Prueba con otro rango de fechas." /></section>
      ) : (
        <>
          {r.byDay.length > 1 && (
            <section className="panel">
              <h2 className="panel-title">Ventas por día</h2>
              <SalesChart r={r} />
            </section>
          )}
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Productos más vendidos</h2>
              <span className="faint small">{r.byProduct.length} {r.byProduct.length === 1 ? 'producto' : 'productos'}</span>
            </div>
            <ol className="top-list">
              {products.map((p, i) => (
                <li key={`${p.name}${p.presentation}`}>
                  <span className="top-n">{i + 1}</span>
                  <div className="top-main">
                    <div className="bars-top"><strong>{p.name} <span className="faint">{p.presentation}</span></strong><span className="num">{money(p.revenue)}</span></div>
                    <div className="bars-track"><span style={{ width: `${(p.revenue / Math.max(1, r.byProduct[0].revenue)) * 100}%` }} /></div>
                    <span className="faint small">{p.qty} {p.qty === 1 ? 'unidad' : 'unidades'} · costo {money(p.cost)} · ganancia <strong className="ink">{money(p.profit)}</strong></span>
                  </div>
                </li>
              ))}
            </ol>
            {r.byProduct.length > 8 && (
              <button className="btn btn-ghost btn-sm top-more" onClick={() => setAllProducts(v => !v)}>
                {allProducts ? 'Ver menos' : `Ver los ${r.byProduct.length}`}
              </button>
            )}
          </section>
          <div className="rep-split">
            <section className="panel">
              <h2 className="panel-title">Cómo pagaron</h2>
              <Bars rows={r.byPayment.map(p => ({ key: p.id, label: p.label, value: p.total, sub: `${p.count} ${p.count === 1 ? 'pedido' : 'pedidos'} · ${r.count ? Math.round((p.count / r.count) * 100) : 0} %` }))} />
            </section>
            <section className="panel">
              <h2 className="panel-title">Ventas por zona</h2>
              <Bars rows={r.byZone.slice(0, 6).map(z => ({ key: z.name, label: z.name, value: z.total, sub: `${z.count} ${z.count === 1 ? 'pedido' : 'pedidos'}` }))} />
            </section>
          </div>
        </>
      )}
    </div>
  )
}
