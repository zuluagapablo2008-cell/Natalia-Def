import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { myOrders } from '../../data/cart.tsx'
import { useSnapshot, useStore } from '../../data/hooks.tsx'
import { STATUS_LABEL } from '../../domain/orders.ts'
import { fmtDateTime, money } from '../../domain/util.ts'
import { Icon } from '../../ui/Icon.tsx'
import { Empty } from '../../ui/kit.tsx'

export function MyOrders() {
  const snap = useSnapshot()
  const store = useStore()
  useEffect(() => { myOrders().forEach(c => { void store.loadOrder(c) }) }, [store])
  const nav = useNavigate()
  const [code, setCode] = useState('')
  const mine = myOrders()
    .map(c => snap.orders.find(o => o.code === c))
    .filter(o => o && (o.payment.status === 'aprobado' || o.payment.method === 'contraentrega'))

  const find = (e: FormEvent) => {
    e.preventDefault()
    if (code.trim()) nav(`/pedido/${code.trim().toUpperCase()}`)
  }

  return (
    <div className="wrap page-pad narrow">
      <h1 className="display h-page">Tus pedidos</h1>
      <p className="faint">Los pedidos que hiciste desde este celular. Desde otro aparato, búscalos con el código que te dimos al comprar.</p>
      <form className="find-order" onSubmit={find}>
        <input className="input" placeholder="Código de seguimiento" value={code} onChange={e => setCode(e.target.value)} aria-label="Código de seguimiento" />
        <button className="btn btn-primary" type="submit">Buscar</button>
      </form>
      {mine.length ? (
        <ul className="my-orders">
          {mine.map(o => o && (
            <li key={o.id}>
              <Link to={`/pedido/${o.code}`}>
                <div>
                  <strong>Pedido #{o.num}</strong>
                  <span className="faint small">{fmtDateTime(o.createdAt)} · {o.lines.length} {o.lines.length === 1 ? 'producto' : 'productos'}</span>
                </div>
                {(o.customerUnread ?? 0) > 0 && <span className="my-unread">{o.customerUnread === 1 ? '1 mensaje' : `${o.customerUnread} mensajes`}</span>}
                <span className={`badge badge-${o.status}`}>{STATUS_LABEL[o.status]}</span>
                <strong className="num">{money(o.total)}</strong>
                <Icon name="right" size={18} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty icon="box" title="Aún no tienes pedidos en este celular" text="Cuando compres, tus pedidos aparecen aquí para que los sigas."
          action={<Link className="btn btn-primary" to="/tienda">Ver productos</Link>} />
      )}
    </div>
  )
}
