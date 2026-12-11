import { useEffect, useState } from 'react'
import { whatsappLink } from '../brand.ts'
import { useSnapshot, useStore } from '../data/hooks.tsx'
import { canCancel, courierLink, courierMessage, isOpen, isPaid, NEXT_ACTION, STATUS_LABEL } from '../domain/orders.ts'
import { fmtDateTime, isoDay, matches, money, timeAgo } from '../domain/util.ts'
import type { Order, OrderStatus } from '../domain/types.ts'
import { Icon, WhatsAppIcon } from '../ui/Icon.tsx'
import { Empty, Sheet, Spinner } from '../ui/kit.tsx'
import { useToast } from '../ui/toast.tsx'

type View = 'activos' | OrderStatus | 'todos' | 'factura'

const VIEWS: { id: View; label: string }[] = [
  { id: 'activos', label: 'Activos' },
  { id: 'recibido', label: 'Nuevos' },
  { id: 'preparacion', label: 'En preparación' },
  { id: 'enviado', label: 'Enviados' },
  { id: 'entregado', label: 'Entregados' },
  { id: 'cancelado', label: 'Cancelados' },
  { id: 'todos', label: 'Todos' },
  { id: 'factura', label: 'Facturas pendientes' },
]

const BOARD: OrderStatus[] = ['recibido', 'preparacion', 'enviado']

/** Vuelve a pintar cada minuto para que "hace 5 min" no se quede quieto. */
function useMinuteTick() {
  const [, set] = useState(0)
  useEffect(() => { const t = setInterval(() => set(n => n + 1), 60000); return () => clearInterval(t) }, [])
}

function OrderCard({ o, onOpen }: { o: Order; onOpen: () => void }) {
  const store = useStore()
  const toast = useToast()
  const { catalog } = useSnapshot()
  const [busy, setBusy] = useState(false)
  const courier = catalog.couriers.find(c => c.id === o.courierId)
  const action = NEXT_ACTION[o.status]
  const items = o.lines.reduce((s, l) => s + l.qty, 0)

  const next = async () => {
    setBusy(true)
    try { await store.advanceOrder(o.id) } catch (e) { toast(e instanceof Error ? e.message : 'No se pudo guardar') }
    setBusy(false)
  }

  return (
    <article className={`ocard ${o.status === 'recibido' ? 'is-new' : ''}`}>
      <button className="ocard-main" onClick={onOpen}>
        <div className="ocard-top">
          <strong className="ocard-num">#{o.num}</strong>
          <span className={`badge badge-${o.status}`}>{STATUS_LABEL[o.status]}</span>
          <span className="faint small ocard-time">{timeAgo(o.createdAt)}</span>
        </div>
        <div className="ocard-name">{o.customer.name}</div>
        <div className="ocard-meta faint">
          <span><Icon name="pin" size={14} /> {o.zoneName}</span>
          <span><Icon name="box" size={14} /> {items} {items === 1 ? 'producto' : 'productos'}</span>
          {courier && <span><Icon name="truck" size={14} /> {courier.name}</span>}
          {o.invoice.status === 'pendiente' && <span className="ocard-invoice"><Icon name="list" size={14} /> Factura</span>}
        </div>
        <div className="ocard-total num">{money(o.total)}</div>
      </button>
      {action && (
        <button className="btn btn-primary btn-sm ocard-next" onClick={next} disabled={busy}>
          {busy ? <Spinner /> : <>{action} <Icon name="right" size={16} /></>}
        </button>
      )}
    </article>
  )
}

const DOC_LABEL: Record<string, string> = { CC: 'Cédula', NIT: 'NIT', CE: 'Cédula de extranjería', PP: 'Pasaporte' }

function InvoiceBlock({ order }: { order: Order }) {
  const store = useStore()
  const toast = useToast()
  const [number, setNumber] = useState(order.invoice.number ?? '')
  const [busy, setBusy] = useState(false)
  const b = order.billing!
  const emitted = order.invoice.status === 'emitida'
  const copy = async () => {
    const text = `${DOC_LABEL[b.docType]} ${b.docNumber}\n${b.name}\n${b.email}`
    try { await navigator.clipboard.writeText(text); toast('Datos copiados') } catch { toast('No se pudo copiar') }
  }
  const mark = async (status: 'emitida' | 'pendiente') => {
    setBusy(true)
    try { await store.setInvoice(order.id, status, status === 'emitida' ? number : null); toast(status === 'emitida' ? 'Factura marcada como emitida' : 'Factura de nuevo pendiente') }
    catch (e) { toast(e instanceof Error ? e.message : 'No se pudo guardar') }
    setBusy(false)
  }
  return (
    <section className="od-block">
      <h3>Factura electrónica</h3>
      <div className={`od-invoice ${emitted ? 'done' : ''}`}>
        <div className="od-invoice-data">
          <strong>{b.name}</strong>
          <span>{DOC_LABEL[b.docType] ?? b.docType} {b.docNumber}</span>
          <span className="faint">{b.email}</span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={copy}>Copiar datos</button>
      </div>
      {emitted ? (
        <div className="od-invoice-done">
          <span className="badge badge-entregado">Emitida{order.invoice.number ? ` · ${order.invoice.number}` : ''}</span>
          <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => mark('pendiente')}>Deshacer</button>
        </div>
      ) : (
        <div className="od-invoice-form">
          <input className="input" placeholder="Número de factura" value={number} maxLength={40} onChange={e => setNumber(e.target.value)} aria-label="Número de factura" />
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => mark('emitida')}>{busy ? <Spinner /> : 'Marcar como emitida'}</button>
        </div>
      )}
    </section>
  )
}

function OrderDetail({ order, onClose }: { order: Order; onClose: () => void }) {
  const store = useStore()
  const toast = useToast()
  const { catalog } = useSnapshot()
  const [busy, setBusy] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const courier = catalog.couriers.find(c => c.id === order.courierId)
  const action = NEXT_ACTION[order.status]

  const run = async (fn: () => Promise<void>, msg?: string) => {
    setBusy(true)
    try { await fn(); if (msg) toast(msg) } catch (e) { toast(e instanceof Error ? e.message : 'No se pudo guardar') }
    setBusy(false)
  }

  const phone = order.customer.phone.replace(/\D/g, '')
  const custWa = phone.length === 10 ? `57${phone}` : phone

  return (
    <Sheet open onClose={onClose} wide title={<span className="od-title">Pedido #{order.num} <span className={`badge badge-${order.status}`}>{STATUS_LABEL[order.status]}</span></span>}
      footer={<>
        {canCancel(order) && (confirmCancel ? (
          <div className="od-confirm">
            <span>¿Cancelar este pedido? La devolución del dinero se hace desde Wompi.</span>
            <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => run(() => store.cancelOrder(order.id), 'Pedido cancelado')}>Sí, cancelar</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setConfirmCancel(false)}>No</button>
          </div>
        ) : (
          <button className="btn btn-ghost" onClick={() => setConfirmCancel(true)}>Cancelar pedido</button>
        ))}
        {action && !confirmCancel && (
          <button className="btn btn-primary od-next" disabled={busy} onClick={() => run(() => store.advanceOrder(order.id), `Pedido #${order.num} actualizado`)}>
            {busy ? <Spinner /> : <>{action} <Icon name="right" size={17} /></>}
          </button>
        )}
      </>}>
      <div className="od">
        <div className="od-col">
          <section className="od-block">
            <h3>Cliente</h3>
            <strong className="od-big">{order.customer.name}</strong>
            <div className="od-contact">
              <a className="btn btn-ghost btn-sm" href={`tel:${phone}`}><Icon name="phone" size={16} /> {order.customer.phone}</a>
              <a className="btn btn-wa btn-sm" href={whatsappLink(`Hola ${order.customer.name.split(' ')[0]}, te escribimos sobre tu pedido #${order.num}`, custWa)} target="_blank" rel="noreferrer"><WhatsAppIcon size={16} /> WhatsApp</a>
            </div>
            {order.customer.email && <span className="faint">{order.customer.email}</span>}
          </section>
          <section className="od-block">
            <h3>Entrega</h3>
            <div className="od-addr"><Icon name="pin" size={18} /><div><strong>{order.address}</strong><span className="faint">{order.zoneName}</span>{order.notes && <span className="od-notes">{order.notes}</span>}</div></div>
          </section>
          <section className="od-block">
            <h3>Domiciliario</h3>
            {catalog.couriers.length ? (
              <>
                <select className="select" value={order.courierId ?? ''} onChange={e => run(() => store.assignCourier(order.id, e.target.value || null), 'Domiciliario asignado')} disabled={order.status === 'cancelado'}>
                  <option value="">Sin asignar</option>
                  {catalog.couriers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {courier && (
                  <a className="btn btn-wa btn-block" href={whatsappLink(courierMessage(order, courier.token ? courierLink(courier.token) : undefined), courier.phone)} target="_blank" rel="noreferrer">
                    <WhatsAppIcon size={18} /> Enviar datos a {courier.name}
                  </a>
                )}
              </>
            ) : <p className="faint">Agrega domiciliarios en la pestaña Domicilios.</p>}
          </section>
        </div>
        <div className="od-col">
          <section className="od-block">
            <h3>Productos</h3>
            <ul className="od-lines">
              {order.lines.map(l => (
                <li key={`${l.productId}:${l.presentationId}`}>
                  <span className="od-qty">{l.qty}</span>
                  <span className="od-lname"><strong>{l.name}</strong><span className="faint">{l.presentation} · {money(l.unit)}</span></span>
                  <span className="num">{money(l.qty * l.unit)}</span>
                </li>
              ))}
            </ul>
            <dl className="sum-totals">
              <div><dt>Subtotal</dt><dd className="num">{money(order.subtotal)}</dd></div>
              <div><dt>Domicilio</dt><dd className="num">{money(order.delivery)}</dd></div>
              <div className="sum-total"><dt>Total</dt><dd className="num">{money(order.total)}</dd></div>
            </dl>
            <p className="od-paid"><Icon name="shield" size={16} /> Pagado con {order.payment.method === 'pse' ? 'PSE' : order.payment.method === 'nequi' ? 'Nequi' : order.payment.method === 'wompi' ? 'Wompi' : 'tarjeta'} · ref {order.payment.reference}</p>
          </section>
          {order.billing && <InvoiceBlock order={order} />}
          <section className="od-block">
            <h3>Historial</h3>
            <ul className="od-history">
              {order.history.map((h, i) => <li key={i}><span className={`badge badge-${h.status}`}>{STATUS_LABEL[h.status]}</span><span className="faint small">{fmtDateTime(h.at)}{h.by ? ` · ${h.by}` : ''}</span></li>)}
            </ul>
          </section>
        </div>
      </div>
    </Sheet>
  )
}

export function Orders() {
  useMinuteTick()
  const snap = useSnapshot()
  const [view, setView] = useState<View>('activos')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)

  const paid = snap.orders.filter(isPaid)
  const inView = (o: Order, v: View) =>
    v === 'activos' ? isOpen(o) : v === 'todos' ? true : v === 'factura' ? o.invoice.status === 'pendiente' && o.status !== 'cancelado' : o.status === v
  const count = (v: View) => paid.filter(o => inView(o, v)).length
  const today = isoDay(new Date())
  const todays = paid.filter(o => isoDay(new Date(o.createdAt)) === today && o.status !== 'cancelado')

  let list = paid.filter(o => inView(o, view))
  if (q.trim()) list = list.filter(o => matches(`${o.num} ${o.code} ${o.customer.name} ${o.customer.phone} ${o.zoneName}`, q))
  if (view === 'activos') list = list.slice().sort((a, b) => a.num - b.num)
  const opened = snap.orders.find(o => o.id === openId)

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="display page-title">Pedidos</h1>
          <p className="faint">Hoy: {todays.length} {todays.length === 1 ? 'pedido' : 'pedidos'} por {money(todays.reduce((s, o) => s + o.total, 0))}</p>
        </div>
        <label className="search">
          <Icon name="search" size={18} />
          <input placeholder="Buscar pedido" value={q} onChange={e => setQ(e.target.value)} />
        </label>
      </div>

      <div className="chips" role="tablist">
        {VIEWS.map(v => (
          <button key={v.id} role="tab" aria-selected={view === v.id} className={view === v.id ? 'on' : ''} onClick={() => setView(v.id)}>
            {v.label} <span>{count(v.id)}</span>
          </button>
        ))}
      </div>

      {!list.length ? (
        <Empty icon="list" title={q ? 'Ningún pedido coincide' : view === 'activos' ? 'No hay pedidos pendientes' : 'No hay pedidos aquí'}
          text={view === 'activos' && !q ? 'Cuando un cliente pague, el pedido aparece aquí al instante con un sonido.' : undefined} />
      ) : view === 'activos' && !q ? (
        <div className="board">
          {BOARD.map(s => {
            const col = list.filter(o => o.status === s)
            return (
              <section key={s} className="board-col">
                <header><span className={`badge badge-${s}`}>{STATUS_LABEL[s]}</span><span className="faint">{col.length}</span></header>
                {col.map(o => <OrderCard key={o.id} o={o} onOpen={() => setOpenId(o.id)} />)}
                {!col.length && <p className="board-empty faint">Nada por ahora</p>}
              </section>
            )
          })}
        </div>
      ) : (
        <div className="olist">{list.map(o => <OrderCard key={o.id} o={o} onOpen={() => setOpenId(o.id)} />)}</div>
      )}

      {opened && <OrderDetail order={opened} onClose={() => setOpenId(null)} />}
    </div>
  )
}
