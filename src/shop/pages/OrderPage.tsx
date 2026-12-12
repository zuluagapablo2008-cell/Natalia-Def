import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { whatsappLink } from '../../brand.ts'
import { useCatalog, useSnapshot, useStore } from '../../data/hooks.tsx'
import { checkWompiReturn } from '../../data/payments.ts'
import { FLOW, isCod, paymentLabel, STATUS_LABEL, STATUS_NOTE, toCollect } from '../../domain/orders.ts'
import { fmtDateTime, money } from '../../domain/util.ts'
import type { Order } from '../../domain/types.ts'
import { Icon, WhatsAppIcon } from '../../ui/Icon.tsx'
import { Empty, Spinner } from '../../ui/kit.tsx'
import { useToast } from '../../ui/toast.tsx'

/** Chat del pedido con la tienda. El código del pedido es la llave: no hace falta cuenta. */
function OrderChat({ order }: { order: Order }) {
  const store = useStore()
  const toast = useToast()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const msgs = order.messages ?? []

  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [msgs.length])
  useEffect(() => { if ((order.customerUnread ?? 0) > 0) void store.markSeen(order.code) }, [store, order.code, order.customerUnread])

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    setBusy(true)
    try { await store.sendMessage(order.code, text); setText('') } catch (err) { toast(err instanceof Error ? err.message : 'No se pudo enviar') }
    setBusy(false)
  }

  return (
    <div className="co-card">
      <h2 className="co-h-plain">Chat con la tienda</h2>
      <div className="chat">
        {msgs.length === 0 ? <p className="faint small chat-empty">¿Tienes alguna pregunta sobre tu pedido? Escríbenos aquí.</p> : msgs.map(m => (
          <div key={m.id} className={`chat-msg ${m.sender === 'cliente' ? 'mine' : ''}`}>
            <p>{m.body}</p>
            <span>{m.sender === 'cliente' ? 'Tú' : 'Tienda'} · {fmtDateTime(m.at)}</span>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form className="chat-form" onSubmit={send}>
        <input className="input" placeholder="Escribe tu mensaje" value={text} maxLength={1000} onChange={e => setText(e.target.value)} aria-label="Mensaje para la tienda" />
        <button className="btn btn-primary btn-sm" disabled={busy || !text.trim()}>{busy ? <Spinner /> : 'Enviar'}</button>
      </form>
    </div>
  )
}

export function OrderPage() {
  const { code = '' } = useParams()
  const [params] = useSearchParams()
  const snap = useSnapshot()
  const { settings } = useCatalog()
  const store = useStore()
  const order = snap.orders.find(o => o.code === code.toUpperCase())
  const [checked, setChecked] = useState(false)
  const finished = order && (order.status === 'entregado' || order.status === 'cancelado' || order.payment.status === 'rechazado')
  const wompiTx = params.get('id')

  // Al volver de Wompi, se le pregunta a Wompi cómo quedó el pago, por si su aviso todavía no llega.
  useEffect(() => {
    if (!wompiTx) return
    void checkWompiReturn(code, wompiTx).finally(() => { void store.loadOrder(code) })
  }, [store, code, wompiTx])

  // Se actualiza solo: más seguido mientras el pedido está en curso, para el chat y el estado.
  useEffect(() => {
    let alive = true
    store.loadOrder(code).finally(() => { if (alive) setChecked(true) })
    const t = setInterval(() => { if (document.visibilityState === 'visible') void store.loadOrder(code) }, finished ? 30000 : 10000)
    return () => { alive = false; clearInterval(t) }
  }, [store, code, finished])

  if (!order && !checked) return <div className="wrap page-pad center-col"><Spinner /></div>

  if (!order) {
    return (
      <div className="wrap page-pad">
        <Empty icon="search" title="No encontramos este pedido" text="Revisa el código o escríbenos por WhatsApp y te ayudamos."
          action={<Link className="btn btn-primary" to="/mis-pedidos">Tus pedidos</Link>} />
      </div>
    )
  }

  const cod = isCod(order)
  const waitingPayment = !cod && order.payment.status === 'pendiente'
  const rejected = order.payment.status === 'rechazado'
  const cancelled = order.status === 'cancelado'
  const stepIndex = FLOW.indexOf(order.status)
  const fresh = params.get('nuevo') === '1' || !!wompiTx
  const when = (s: string) => order.history.find(h => h.status === s)?.at
  const first = order.customer.name.split(' ')[0]

  return (
    <div className="wrap page-pad narrow">
      {fresh && !waitingPayment && !rejected && (
        <div className="thanks">
          <div className="thanks-icon"><Icon name="check" size={30} /></div>
          <h1 className="display h-page">¡Gracias, {first}!</h1>
          <p className="muted">
            {cod ? `Recibimos tu pedido. Pagas ${money(order.total)} al recibirlo, en efectivo o transferencia.` : 'Tu pago fue aprobado y ya recibimos tu pedido.'} Aquí puedes seguirlo y escribirnos.
          </p>
        </div>
      )}
      {!(fresh && !waitingPayment && !rejected) && <h1 className="display h-page">Pedido #{order.num}</h1>}

      <div className="co-card track">
        <div className="track-head">
          <div>
            <span className="faint small">Código de seguimiento</span>
            <strong className="track-code">{order.code}</strong>
          </div>
          <span className={`badge badge-${waitingPayment || rejected ? 'pendiente' : order.status}`}>
            {rejected ? 'Pago rechazado' : waitingPayment ? 'Pago pendiente' : STATUS_LABEL[order.status]}
          </span>
        </div>

        {rejected ? (
          <p className="muted">El pago no se aprobó, así que el pedido no se procesó. Puedes volver a intentarlo desde el carrito.</p>
        ) : waitingPayment ? (
          <p className="muted"><Spinner /> Estamos confirmando tu pago con Wompi. Esta página se actualiza sola.</p>
        ) : cancelled ? (
          <p className="muted">{STATUS_NOTE.cancelado}</p>
        ) : (
          <ol className="timeline">
            {FLOW.map((s, i) => (
              <li key={s} className={i < stepIndex ? 'done' : i === stepIndex ? 'now' : ''}>
                <span className="tl-dot">{i <= stepIndex ? <Icon name="check" size={14} /> : null}</span>
                <div>
                  <strong>{STATUS_LABEL[s]}</strong>
                  {i === stepIndex && <p className="muted">{s === 'recibido' && cod ? 'Recibimos tu pedido.' : STATUS_NOTE[s]}</p>}
                  {when(s) && <span className="faint small">{fmtDateTime(when(s)!)}</span>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {!rejected && !waitingPayment && <OrderChat order={order} />}

      <div className="co-card">
        <h2 className="co-h-plain">Resumen</h2>
        <ul className="sum-lines">
          {order.lines.map(l => (
            <li key={`${l.productId}:${l.presentationId}`}>
              <span><strong>{l.qty} x</strong> {l.name} <span className="faint">{l.presentation}</span></span>
              <span className="num">{money(l.qty * l.unit)}</span>
            </li>
          ))}
        </ul>
        <dl className="sum-totals">
          <div><dt>Subtotal</dt><dd className="num">{money(order.subtotal)}</dd></div>
          <div><dt>Domicilio · {order.zoneName}</dt><dd className="num">{order.delivery === 0 ? 'Gratis' : money(order.delivery)}</dd></div>
          <div className="sum-total"><dt>{toCollect(order) > 0 ? 'Total a pagar al recibir' : 'Total'}</dt><dd className="num">{money(order.total)}</dd></div>
        </dl>
        {!waitingPayment && !rejected && <p className="track-pay"><Icon name={toCollect(order) > 0 ? 'alert' : 'shield'} size={16} /> {paymentLabel(order)}</p>}
        {order.invoice.status !== 'no_aplica' && (
          <p className="track-invoice">
            <Icon name="list" size={17} />
            {order.invoice.status === 'emitida'
              ? <>Factura electrónica emitida{order.invoice.number ? ` · ${order.invoice.number}` : ''}. Te llegó a {order.billing?.email}.</>
              : <>Tu factura electrónica está en proceso y te llega a {order.billing?.email}.</>}
          </p>
        )}
        <div className="track-addr">
          <Icon name="pin" size={18} />
          <div><strong>{order.address}</strong>{order.notes && <span className="faint">{order.notes}</span>}</div>
        </div>
      </div>

      <div className="track-actions">
        <a className="btn btn-wa" href={whatsappLink(`Hola ${settings.storeName}, tengo una pregunta sobre mi pedido #${order.num} con código ${order.code}`, settings.whatsapp)} target="_blank" rel="noreferrer">
          <WhatsAppIcon size={19} /> Escribir por WhatsApp
        </a>
        <Link className="btn btn-ghost" to="/mis-pedidos">Tus pedidos</Link>
      </div>
    </div>
  )
}
