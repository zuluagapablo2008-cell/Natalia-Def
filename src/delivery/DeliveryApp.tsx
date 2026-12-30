import { useCallback, useEffect, useState } from 'react'
import { phoneDisplay, whatsappLink } from '../brand.ts'
import { useStore } from '../data/hooks.tsx'
import { amountLabel } from '../domain/pricing.ts'
import { money } from '../domain/util.ts'
import type { CashMethod, DeliveryAction, DeliveryView } from '../domain/types.ts'
import { Icon, WhatsAppIcon } from '../ui/Icon.tsx'
import { Empty, Spinner } from '../ui/kit.tsx'
import { Logo } from '../ui/Logo.tsx'
import { useToast } from '../ui/toast.tsx'

const REFRESH_MS = 20000

const mapsLink = (o: DeliveryView) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address}, ${o.zoneName}, ${o.store.city}`)}`

const customerWa = (phone: string) => { const d = phone.replace(/\D/g, ''); return d.length === 10 ? `57${d}` : d }

/**
 * Lo que ve quien lleva un pedido. No pide nombre ni cuenta: el enlace es solo de este pedido,
 * y la tienda lo puede cambiar si hace falta.
 */
export function DeliveryApp({ token }: { token: string }) {
  const store = useStore()
  const toast = useToast()
  const [o, setO] = useState<DeliveryView | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [cash, setCash] = useState<CashMethod | null>(null)

  const load = useCallback(async () => {
    if (!token) { setError('Abre el enlace completo que te mandó la tienda.'); setLoading(false); return }
    try { setO(await store.deliveryView(token)); setError('') } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos cargar el pedido.') }
    setLoading(false)
  }, [store, token])

  useEffect(() => {
    void load()
    const t = setInterval(() => { if (document.visibilityState === 'visible') void load() }, REFRESH_MS)
    return () => clearInterval(t)
  }, [load])

  useEffect(() => { if (o) document.title = `Entrega #${o.num} · ${o.store.name}` }, [o])

  const run = async (a: DeliveryAction) => {
    setBusy(true)
    try {
      setO(await store.deliveryUpdate(token, a, cash ?? undefined))
      toast(a === 'salio' ? 'Listo, vas en camino' : 'Pedido entregado. ¡Gracias!')
      setConfirm(false)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo guardar')
      void load()
    }
    setBusy(false)
  }

  if (loading) return <div className="dl-center"><Spinner /></div>
  if (!o) return <div className="dl-center"><Logo /><Empty icon="alert" title="No pudimos abrir este pedido" text={error} /></div>

  const first = o.customer.name.split(' ')[0]
  const cancelled = o.status === 'cancelado'
  const delivered = o.status === 'entregado'
  const onTheWay = o.status === 'enviado'

  const mainAction = !cancelled && !delivered && (onTheWay ? (
    confirm ? (
      <div className="dcard-confirm">
        <span>¿Entregaste el pedido a {first}?</span>
        {o.collect > 0 && (
          <div className="dl-cash" role="radiogroup" aria-label="Cómo te pagaron">
            {(['efectivo', 'transferencia'] as const).map(c => (
              <button key={c} role="radio" aria-checked={cash === c} className={`pay-m ${cash === c ? 'on' : ''}`} onClick={() => setCash(c)}>
                <strong>{c === 'efectivo' ? 'Me pagó en efectivo' : 'Me pagó por transferencia'}</strong>
              </button>
            ))}
          </div>
        )}
        <div>
          <button className="btn btn-ghost" disabled={busy} onClick={() => setConfirm(false)}>No</button>
          <button className="btn btn-accent" disabled={busy || (o.collect > 0 && !cash)} onClick={() => run('entregado')}>{busy ? <Spinner /> : 'Sí, entregado'}</button>
        </div>
      </div>
    ) : (
      <>
        <button className="btn dl-big dl-go" onClick={() => setConfirm(true)}><Icon name="check" size={22} /> Marcar como entregado</button>
        <p className="dl-hint">Tócalo cuando el cliente tenga el pedido en la mano.</p>
      </>
    )
  ) : (
    <>
      <button className="btn dl-big dl-go" disabled={busy} onClick={() => run('salio')}>
        {busy ? <Spinner /> : <><Icon name="truck" size={22} /> Ya salí</>}
      </button>
      <p className="dl-hint">Tócalo cuando salgas con el pedido. Al cliente y a la tienda les aparece que va en camino.</p>
    </>
  ))

  return (
    <div className="dl">
      <header className="dl-top"><Logo /><span className="faint small">Entrega</span></header>
      <main className="dl-main">
        <div className="dl-hello">
          <span className="faint small">Entrega de {o.store.name}</span>
          <h1 className="display">#{o.num}</h1>
          {(delivered || cancelled) && <p className="faint">{delivered ? 'Este pedido ya se entregó.' : 'Este pedido fue cancelado.'}</p>}
        </div>
        {error && <p className="co-fail"><Icon name="alert" size={17} /> {error}</p>}

        {cancelled ? (
          <div className="dl-alert"><Icon name="alert" size={20} /> No lo entregues. Si ya lo tienes, devuélvelo a la tienda.</div>
        ) : (
          <section className="dl-box">
            {mainAction}
            <a className="btn dl-big dl-map" href={mapsLink(o)} target="_blank" rel="noreferrer"><Icon name="pin" size={22} /> Abrir dirección en el mapa</a>
            {!delivered && (
              <p className="dl-check"><Icon name="pin" size={17} /> Antes de salir, corrobora que la dirección del mapa coincida con la de abajo. Si ves algo raro, llama o escribe al cliente.</p>
            )}
          </section>
        )}

        <section className="dl-box">
          <h2 className="dl-h">Entregar a</h2>
          <div className="dcard-who">
            <strong>{o.customer.name}</strong>
            <span>{phoneDisplay(o.customer.phone)}</span>
          </div>
          <div className="dcard-contact">
            <a className="btn btn-ghost btn-sm" href={`tel:${o.customer.phone.replace(/\D/g, '')}`}><Icon name="phone" size={16} /> Llamar</a>
            <a className="btn btn-wa btn-sm" target="_blank" rel="noreferrer"
              href={whatsappLink(`Hola ${first}, llevo tu pedido de ${o.store.name}. ${onTheWay ? 'Voy en camino.' : 'Ya casi salgo.'}`, customerWa(o.customer.phone))}>
              <WhatsAppIcon size={16} /> WhatsApp
            </a>
          </div>
          <div className="dcard-addr">
            <Icon name="pin" size={20} />
            <div>
              <strong>{o.address}</strong>
              <span>{o.zoneName}, {o.store.city}</span>
              {o.notes && <span className="dcard-notes">{o.notes}</span>}
            </div>
          </div>
        </section>

        {!cancelled && (
          <section className="dl-box">
            <h2 className="dl-h">Cobro</h2>
            {o.collect > 0 ? (
              <div className="dl-collect">
                <span>Cobrar al entregar</span>
                <strong className="num">{money(o.collect)}</strong>
                <small>En efectivo o por transferencia</small>
              </div>
            ) : (
              <p className="dl-paid"><Icon name="shield" size={20} /> {delivered && o.payment.method === 'contraentrega' ? `Cobrado en ${o.payment.cashMethod ?? 'efectivo'}.` : 'El cliente ya pagó en línea. No cobres nada.'}</p>
            )}
          </section>
        )}

        <section className="dl-box">
          <h2 className="dl-h">Lo que llevas</h2>
          <ul className="dl-lines">
            {o.lines.map(l => <li key={`${l.productId}:${l.presentationId}`}><strong>{amountLabel(l.presentation, l.qty)}</strong> de {l.name}</li>)}
          </ul>
        </section>

        <a className="dl-help" href={whatsappLink(`Hola, llevo el pedido #${o.num} y tengo una pregunta.`, o.store.whatsapp)} target="_blank" rel="noreferrer">
          <WhatsAppIcon size={18} /> Escribirle a la tienda
        </a>
      </main>
    </div>
  )
}
