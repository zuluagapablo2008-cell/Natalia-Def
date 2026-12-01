import { useMemo, useState } from 'react'
import { useSnapshot } from '../data/hooks.tsx'
import { buildReport, type Report } from '../domain/report.ts'
import { isoDay, money } from '../domain/util.ts'
import { Icon } from '../ui/Icon.tsx'
import { Empty, Spinner } from '../ui/kit.tsx'
import { useToast } from '../ui/toast.tsx'
import { downloadBlob, reportWorkbook } from './excel.ts'

type Preset = 'hoy' | '7' | '30' | 'mes' | 'rango'

function presetRange(p: Preset): [string, string] {
  const now = new Date()
  const today = isoDay(now)
  const back = (n: number) => { const d = new Date(now); d.setDate(d.getDate() - n); return isoDay(d) }
  switch (p) {
    case 'hoy': return [today, today]
    case '7': return [back(6), today]
    case '30': return [back(29), today]
    case 'mes': return [isoDay(new Date(now.getFullYear(), now.getMonth(), 1)), today]
    default: return [back(6), today]
  }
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

const dayLabel = (iso: string, long = false) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('es-CO', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' })

function SalesChart({ r }: { r: Report }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = niceMax(Math.max(...r.byDay.map(d => d.sales)))
  const ticks = [max, max / 2, 0]
  const many = r.byDay.length > 14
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
          <span key={d.day}>{!many || i % Math.ceil(r.byDay.length / 7) === 0 ? dayLabel(d.day) : ''}</span>
        ))}
      </div>
    </div>
  )
}

export function Reports() {
  const { orders } = useSnapshot()
  const toast = useToast()
  const [preset, setPreset] = useState<Preset>('7')
  const [custom, setCustom] = useState<[string, string]>(presetRange('7'))
  const [busy, setBusy] = useState(false)
  const [from, to] = preset === 'rango' ? custom : presetRange(preset)
  const r = useMemo(() => buildReport(orders, from, to), [orders, from, to])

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
        <div className="chips">
          {presets.map(p => <button key={p.id} className={preset === p.id ? 'on' : ''} onClick={() => setPreset(p.id)}>{p.label}</button>)}
        </div>
        {preset === 'rango' && (
          <div className="date-range">
            <input className="input" type="date" value={custom[0]} max={custom[1]} onChange={e => setCustom([e.target.value, custom[1]])} aria-label="Desde" />
            <span className="faint">a</span>
            <input className="input" type="date" value={custom[1]} min={custom[0]} onChange={e => setCustom([custom[0], e.target.value])} aria-label="Hasta" />
          </div>
        )}
      </div>

      <div className="kpis">
        <div className="kpi"><span>Ventas</span><strong className="num">{money(r.sales)}</strong><small className="faint">más {money(r.delivery)} de domicilios</small></div>
        <div className="kpi"><span>Pedidos</span><strong className="num">{r.count}</strong><small className="faint">ticket promedio {money(r.avgTicket)}</small></div>
        <div className="kpi"><span>Costo de productos</span><strong className="num">{money(r.cost)}</strong><small className="faint">según el costo de cada presentación</small></div>
        <div className="kpi kpi-hl"><span>Ganancia</span><strong className="num">{money(r.profit)}</strong><small>margen de {Math.round(r.margin * 100)} %</small></div>
      </div>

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
            <h2 className="panel-title">Productos más vendidos</h2>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Producto</th><th className="r">Unidades</th><th className="r">Ventas</th><th className="r">Costo</th><th className="r">Ganancia</th></tr></thead>
                <tbody>
                  {r.byProduct.map(p => (
                    <tr key={`${p.name}${p.presentation}`}>
                      <td><strong>{p.name}</strong> <span className="faint">{p.presentation}</span></td>
                      <td className="r num">{p.qty}</td>
                      <td className="r num">{money(p.revenue)}</td>
                      <td className="r num faint">{money(p.cost)}</td>
                      <td className="r num"><strong>{money(p.profit)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
