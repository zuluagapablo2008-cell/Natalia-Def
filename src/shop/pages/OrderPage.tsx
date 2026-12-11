import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { whatsappLink } from '../../brand.ts'
import { useCatalog, useSnapshot, useStore } from '../../data/hooks.tsx'
import { FLOW, STATUS_LABEL, STATUS_NOTE } from '../../domain/orders.ts'
import { fmtDateTime, money } from '../../domain/util.ts'
import { Icon, WhatsAppIcon } from '../../ui/Icon.tsx'
import { Empty, Spinner } from '../../ui/kit.tsx'

export function OrderPage() {
  const { code = '' } = useParams()
  const [params] = useSearchParams()
  const snap = useSnapshot()
  const { settings } = useCatalog()
  const store = useStore()
  const order = snap.orders.find(o => o.code === code.toUpperCase())
  const [checked, setChecked] = useState(false)
  const done = order && (order.status === 'entregado' || order.status === 'cancelado' || order.payment.status === 'rechazado')

  useEffect(() => {
    let alive = true
    store.loadOrder(code).finally(() => { if (alive) setChecked(true) })
    if (done) return () => { alive = false }
    const t = setInterval(() => { void store.loadOrder(code) }, 15000)
    return () => { alive = false; clearInterval(t) }
  }, [store, code, done])

  if (!order && !checked) return <div className="wrap page-pad center-col"><Spinner /></div>

  if (!order) {
    return (
      <div className="wrap page-pad">
        <Empty icon="search" title="No encontramos este pedido" text="Revisa el código o escríbenos por WhatsApp y te ayudamos."
          action={<Link className="btn btn-primary" to="/mis-pedidos">Mis pedidos</Link>} />
      </div>
    )
  }

  const unpaid = order.payment.status !== 'aprobado'
  const cancelled = order.status === 'cancelado'
  const stepIndex = FLOW.indexOf(order.status)
  const fresh = params.get('nuevo') === '1'
  const when = (s: string) => order.history.find(h => h.status === s)?.at

  return (
    <div className="wrap page-pad narrow">
      {fresh && !unpaid && (
        <div className="thanks">
          <div className="thanks-icon"><Icon name="check" size={30} /></div>
          <h1 className="display h-page">¡Gracias, {order.customer.name.split(' ')[0]}!</h1>
          <p className="muted">Tu pago fue aprobado y ya recibimos tu pedido. Guarda esta página para seguirlo.</p>
        </div>
      )}
      {!fresh && <h1 className="display h-page">Pedido #{order.num}</h1>}

      <div className="co-card track">
        <div className="track-head">
          <div>
            <span className="faint small">Código de seguimiento</span>
            <strong className="track-code">{order.code}</strong>
          </div>
          <span className={`badge badge-${unpaid ? 'pendiente' : order.status}`}>
            {unpaid ? (order.payment.status === 'rechazado' ? 'Pago rechazado' : 'Pago pendiente') : STATUS_LABEL[order.status]}
          </span>
        </div>

        {unpaid ? (
          <p className="muted">
            {order.payment.status === 'rechazado'
              ? 'El pago no se aprobó, así que el pedido no se procesó. Puedes volver a intentarlo desde el carrito.'
              : 'Estamos esperando la confirmación de tu pago. Esta página se actualiza sola.'}
          </p>
        ) : cancelled ? (
          <p className="muted">{STATUS_NOTE.cancelado}</p>
        ) : (
          <ol className="timeline">
            {FLOW.map((s, i) => (
              <li key={s} className={i < stepIndex ? 'done' : i === stepIndex ? 'now' : ''}>
                <span className="tl-dot">{i <= stepIndex ? <Icon name="check" size={14} /> : null}</span>
                <div>
                  <strong>{STATUS_LABEL[s]}</strong>
                  {i === stepIndex && <p className="muted">{STATUS_NOTE[s]}</p>}
                  {when(s) && <span className="faint small">{fmtDateTime(when(s)!)}</span>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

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
          <div className="sum-total"><dt>Total pagado</dt><dd className="num">{money(order.total)}</dd></div>
        </dl>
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
        <Link className="btn btn-ghost" to="/tienda">Seguir comprando</Link>
      </div>
    </div>
  )
}
