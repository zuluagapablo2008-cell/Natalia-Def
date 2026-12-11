import { useCallback, useEffect, useState } from 'react'
import { phoneDisplay, whatsappLink } from '../brand.ts'
import { useStore } from '../data/hooks.tsx'
import { courierPending } from '../domain/orders.ts'
import { fmtDateTime, timeAgo } from '../domain/util.ts'
import type { CourierAction, CourierSession, Order } from '../domain/types.ts'
import { Icon, WhatsAppIcon } from '../ui/Icon.tsx'
import { Empty, Spinner } from '../ui/kit.tsx'
import { Logo } from '../ui/Logo.tsx'
import { useToast } from '../ui/toast.tsx'

const REFRESH_MS = 20000

const mapsLink = (o: Order, city: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address}, ${o.zoneName}, ${city}`)}`

const customerWa = (phone: string) => { const d = phone.replace(/\D/g, ''); return d.length === 10 ? `57${d}` : d }

function DeliveryCard({ o, session, onAction }: { o: Order; session: CourierSession; onAction: (o: Order, a: CourierAction) => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const onTheWay = o.status === 'enviado'
  const first = o.customer.name.split(' ')[0]

  const run = async (a: CourierAction) => {
    setBusy(true)
    await onAction(o, a)
    setBusy(false)
    setConfirm(false)
  }

  return (
    <article className={`dcard ${onTheWay ? 'is-way' : ''}`}>
      <header className="dcard-top">
        <strong className="dcard-num">#{o.num}</strong>
        <span className={`badge ${onTheWay ? 'badge-enviado' : 'badge-preparacion'}`}>{onTheWay ? 'En camino' : 'Por recoger'}</span>
        <span className="faint small dcard-time">{timeAgo(o.createdAt)}</span>
      </header>

      <div className="dcard-who">
        <strong>{o.customer.name}</strong>
        <span className="faint">{phoneDisplay(o.customer.phone)}</span>
      </div>

      <a className="dcard-addr" href={mapsLink(o, session.store.city)} target="_blank" rel="noreferrer">
        <Icon name="pin" size={20} />
        <div>
          <strong>{o.address}</strong>
          <span>{o.zoneName}</span>
          {o.notes && <span className="dcard-notes">{o.notes}</span>}
        </div>
        <span className="dcard-go">Cómo llegar <Icon name="external" size={14} /></span>
      </a>

      <div className="dcard-contact">
        <a className="btn btn-ghost btn-sm" href={`tel:${o.customer.phone.replace(/\D/g, '')}`}><Icon name="phone" size={16} /> Llamar</a>
        <a className="btn btn-wa btn-sm" target="_blank" rel="noreferrer"
          href={whatsappLink(`Hola ${first}, soy el domiciliario de ${session.store.name}. ${onTheWay ? 'Voy en camino con tu pedido.' : 'Tengo tu pedido.'}`, customerWa(o.customer.phone))}>
          <WhatsAppIcon size={16} /> WhatsApp
        </a>
      </div>

      <ul className="dcard-lines">
        {o.lines.map(l => (
          <li key={`${l.productId}:${l.presentationId}`}><span className="dcard-qty">{l.qty}</span> {l.name} <span className="faint">{l.presentation}</span></li>
        ))}
      </ul>

      <p className="dcard-paid"><Icon name="shield" size={16} /> Ya está pagado. No hay que cobrar nada.</p>

      {onTheWay ? (
        confirm ? (
          <div className="dcard-confirm">
            <span>¿Entregaste el pedido #{o.num} a {first}?</span>
            <div>
              <button className="btn btn-ghost" disabled={busy} onClick={() => setConfirm(false)}>No</button>
              <button className="btn btn-accent" disabled={busy} onClick={() => run('entregado')}>{busy ? <Spinner /> : 'Sí, entregado'}</button>
            </div>
          </div>
        ) : (
          <button className="btn btn-accent btn-lg btn-block" onClick={() => setConfirm(true)}><Icon name="check" size={19} /> Marcar como entregado</button>
        )
      ) : (
        <button className="btn btn-primary btn-lg btn-block" disabled={busy} onClick={() => run('salio')}>
          {busy ? <Spinner /> : <><Icon name="truck" size={19} /> Salí con el pedido</>}
        </button>
      )}
    </article>
  )
}

export function CourierApp({ token }: { token: string }) {
  const store = useStore()
  const toast = useToast()
  const [session, setSession] = useState<CourierSession | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!token) { setError('Abre el enlace completo que te mandó la tienda.'); setLoading(false); return }
    try {
      setSession(await store.courierSession(token))
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos cargar tus entregas.')
    }
    setLoading(false)
  }, [store, token])

  useEffect(() => {
    void load()
    const t = setInterval(() => { if (document.visibilityState === 'visible') void load() }, REFRESH_MS)
    const onVisible = () => { if (document.visibilityState === 'visible') void load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVisible) }
  }, [load])

  useEffect(() => {
    if (session) document.title = `Entregas · ${session.store.name}`
  }, [session])

  const onAction = async (o: Order, a: CourierAction) => {
    try {
      const updated = await store.courierUpdate(token, o.id, a)
      setSession(s => s && { ...s, orders: s.orders.map(x => (x.id === updated.id ? updated : x)) })
      toast(a === 'salio' ? `Pedido #${o.num} en camino` : `Pedido #${o.num} entregado`)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo guardar')
      void load()
    }
  }

  if (loading) return <div className="dl-center"><Spinner /></div>

  if (!session) {
    return (
      <div className="dl-center">
        <Logo />
        <Empty icon="alert" title="No pudimos abrir tus entregas" text={error} />
      </div>
    )
  }

  const pending = courierPending(session.orders)
  const done = session.orders.filter(o => o.status === 'entregado').sort((a, b) => b.num - a.num)
  const deliveredAt = (o: Order) => o.history.findLast(h => h.status === 'entregado')?.at ?? o.createdAt

  return (
    <div className="dl">
      <header className="dl-top">
        <Logo />
        <button className="icon-btn" aria-label="Actualizar" onClick={() => { setLoading(true); void load() }}><Icon name="clock" /></button>
      </header>
      <main className="dl-main">
        <div className="dl-hello">
          <h1 className="display">Hola, {session.courier.name}</h1>
          <p className="faint">{pending.length ? `Tienes ${pending.length} ${pending.length === 1 ? 'entrega pendiente' : 'entregas pendientes'}.` : 'No tienes entregas pendientes.'} Esta página se actualiza sola.</p>
        </div>
        {error && <p className="co-fail"><Icon name="alert" size={17} /> {error}</p>}

        {pending.length ? (
          <div className="dl-list">{pending.map(o => <DeliveryCard key={o.id} o={o} session={session} onAction={onAction} />)}</div>
        ) : (
          <Empty icon="truck" title="Todo entregado" text="Cuando la tienda te asigne un pedido, aparece aquí." />
        )}

        {done.length > 0 && (
          <section className="dl-done">
            <h2>Entregados hoy</h2>
            <ul>
              {done.map(o => (
                <li key={o.id}><strong>#{o.num}</strong><span>{o.customer.name} · {o.zoneName}</span><span className="faint small">{fmtDateTime(deliveredAt(o))}</span></li>
              ))}
            </ul>
          </section>
        )}

        <a className="dl-help" href={whatsappLink(`Hola, soy ${session.courier.name}, el domiciliario. Tengo una pregunta.`, session.store.whatsapp)} target="_blank" rel="noreferrer">
          <WhatsAppIcon size={18} /> Escribirle a la tienda
        </a>
      </main>
    </div>
  )
}
