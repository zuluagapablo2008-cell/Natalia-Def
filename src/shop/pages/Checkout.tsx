import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { rememberCustomer, rememberOrder, savedCustomer, useCart } from '../../data/cart.tsx'
import { useCatalog, useStore } from '../../data/hooks.tsx'
import { paymentsAreReal, redirectToWompi } from '../../data/payments.ts'
import { amountLabel, billingProblem, deliveryFee, DOC_TYPES, priceLines, subtotalOf } from '../../domain/pricing.ts'
import { money } from '../../domain/util.ts'
import type { Billing, Order, PaymentMethod } from '../../domain/types.ts'
import { Icon } from '../../ui/Icon.tsx'
import { Empty, Field, Sheet, Spinner, Stepper } from '../../ui/kit.tsx'
import { finishSend, SendButton, useTween, type SendPhase } from '../../ui/motion.tsx'
import { ProductImage } from '../../ui/ProductImage.tsx'
import { FreeDeliveryBar } from '../FreeDeliveryBar.tsx'

/** Las dos formas de pago de la tienda. Wompi ya trae tarjeta, PSE, Nequi y botón Bancolombia. */
const METHODS: { id: PaymentMethod; label: string; icon: 'card' | 'truck'; text: string }[] = [
  { id: 'wompi', label: 'Pagar en línea', icon: 'card', text: 'Tarjeta, PSE, Nequi o Bancolombia, con Wompi' },
  { id: 'contraentrega', label: 'Pago contra entrega', icon: 'truck', text: 'En efectivo o transferencia al recibir' },
]

export function Checkout() {
  const catalog = useCatalog()
  const store = useStore()
  const cart = useCart()
  const nav = useNavigate()
  const saved = savedCustomer()

  const [name, setName] = useState(saved.name ?? '')
  const [phone, setPhone] = useState(saved.phone ?? '')
  const [email, setEmail] = useState(saved.email ?? '')
  const [zoneId, setZoneId] = useState(saved.zoneId && catalog.zones.some(z => z.id === saved.zoneId) ? saved.zoneId : '')
  const [address, setAddress] = useState(saved.address ?? '')
  const [notes, setNotes] = useState(saved.notes ?? '')
  const [method, setMethod] = useState<PaymentMethod>('wompi')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [phase, setPhase] = useState<SendPhase>('idle')
  const [fail, setFail] = useState('')
  const [pending, setPending] = useState<Order | null>(null)
  const [wantsInvoice, setWantsInvoice] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [billing, setBilling] = useState<Billing>({ docType: 'CC', docNumber: '', name: '', email: '' })
  const billingOn = catalog.settings.billingEnabled

  const { lines } = priceLines(cart.items, catalog)
  const subtotal = subtotalOf(lines)
  const zone = catalog.zones.find(z => z.id === zoneId)
  const delivery = zone ? deliveryFee(catalog.settings, subtotal, zone) : 0
  const total = subtotal + delivery
  const shownTotal = useTween(total)
  const ok = {
    name: name.trim().length >= 3,
    phone: phone.replace(/\D/g, '').length >= 7,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()),
    zone: !!zoneId,
    address: address.trim().length >= 5,
  }
  const done = { datos: ok.name && ok.phone && ok.email, entrega: ok.zone && ok.address }
  const stepsDone = Number(done.datos) + Number(done.entrega)
  const count = lines.reduce((n, l) => n + l.qty, 0)

  if (!lines.length && !pending) {
    return (
      <div className="wrap page-pad">
        <Empty icon="cart" title="No hay nada para pagar" text="Tu carrito está vacío."
          action={<Link className="btn btn-primary" to="/tienda">Ver productos</Link>} />
      </div>
    )
  }

  // Apenas el campo queda bien, el error desaparece sin esperar a enviar.
  const liveErrors = Object.fromEntries(Object.entries(errors).filter(([k]) => !(k in ok && ok[k as keyof typeof ok])))

  const validate = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Escribe tu nombre'
    if (phone.replace(/\D/g, '').length < 7) e.phone = 'Escribe un celular válido'
    if (!email.trim()) e.email = 'Escribe tu correo para enviarte el comprobante'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = 'Revisa el correo'
    if (!zoneId) e.zone = 'Elige tu zona'
    if (!address.trim()) e.address = 'Escribe la dirección'
    if (billingOn && wantsInvoice) {
      const problem = billingProblem(billing)
      if (problem) e.billing = problem
    }
    if (!accepted) e.terms = 'Acepta los términos y la política de privacidad para continuar'
    setErrors(e)
    return !Object.keys(e).length
  }

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    setFail('')
    if (!validate()) return
    setBusy(true)
    setPhase('sending')
    const startedAt = Date.now()
    try {
      rememberCustomer({ name, phone, email, zoneId, address, notes })
      const order = await store.placeOrder({
        customer: { name, phone, email }, zoneId, address, notes, items: cart.items,
        billing: billingOn && wantsInvoice ? billing : null,
      }, method)
      rememberOrder(order.code)
      await finishSend(setPhase, startedAt)
      if (method === 'contraentrega') {
        cart.clear()
        nav(`/pedido/${order.code}?nuevo=1`, { replace: true })
        return
      }
      if (paymentsAreReal) {
        await redirectToWompi(order)
        return
      }
      setPending(order)
      setPhase('idle')
    } catch (e) {
      setPhase('idle')
      setFail(e instanceof Error ? e.message : 'Algo salió mal. Intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  const settle = async (approved: boolean) => {
    if (!pending) return
    setBusy(true)
    const o = await store.settleDemoPayment(pending.code, approved)
    setBusy(false)
    if (approved) {
      cart.clear()
      setPending(null)
      nav(`/pedido/${o.code}?nuevo=1`, { replace: true })
    } else {
      setPending(null)
      setFail('El pago fue rechazado. Puedes intentarlo de nuevo con otro medio de pago.')
    }
  }

  return (
    <div className="wrap page-pad">
      <Link to="/tienda" className="back"><Icon name="left" size={18} /> Seguir comprando</Link>
      <div className="co-top">
        <h1 className="display h-page">Finalizar <em>compra</em></h1>
        <ol className="co-steps" style={{ ['--co-p' as string]: `${stepsDone / 2}` }} aria-label="Pasos de la compra">
          <li className={done.datos ? 'done' : 'now'}><span>{done.datos ? <Icon name="check" size={14} /> : 1}</span>Tus datos</li>
          <li className={done.entrega ? 'done' : done.datos ? 'now' : ''}><span>{done.entrega ? <Icon name="check" size={14} /> : 2}</span>Entrega</li>
          <li className={done.datos && done.entrega ? 'now' : ''}><span>3</span>Pago</li>
        </ol>
      </div>
      <form className="co" onSubmit={submit} noValidate>
        <div className="co-main">
          <section className={`co-card ${done.datos ? 'co-ok' : ''}`}>
            <h2 className="co-h"><span>{done.datos ? <Icon name="check" size={15} /> : 1}</span> Tus datos</h2>
            <div className="grid-2">
              <Field label="Nombre completo" error={liveErrors.name} ok={ok.name}>
                <input className="input" autoComplete="name" value={name} onChange={e => setName(e.target.value)} />
              </Field>
              <Field label="Celular" error={liveErrors.phone} ok={ok.phone} hint="Te escribimos por aquí si hace falta">
                <input className="input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} />
              </Field>
            </div>
            <Field label="Correo" error={liveErrors.email} ok={ok.email} hint="Aquí te llega el comprobante de compra y el aviso de entrega">
              <input className="input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
            </Field>
          </section>

          <section className={`co-card ${done.entrega ? 'co-ok' : ''}`}>
            <h2 className="co-h"><span>{done.entrega ? <Icon name="check" size={15} /> : 2}</span> Entrega</h2>
            <Field label="Zona" error={liveErrors.zone} ok={ok.zone}>
              <select className="select" value={zoneId} onChange={e => setZoneId(e.target.value)}>
                <option value="">Elige tu zona</option>
                {catalog.zones.map(z => <option key={z.id} value={z.id}>{z.name} · domicilio {money(z.fee)}</option>)}
              </select>
            </Field>
            <Field label="Dirección" error={liveErrors.address} ok={ok.address}>
              <input className="input" autoComplete="street-address" placeholder="Calle, número, apartamento" value={address} onChange={e => setAddress(e.target.value)} />
            </Field>
            <Field label="Indicaciones para el domiciliario" hint="Opcional">
              <input className="input" placeholder="Torre, portería, a quién entregar" value={notes} onChange={e => setNotes(e.target.value)} />
            </Field>
            <p className="faint small co-hours"><Icon name="clock" size={15} /> {catalog.settings.hours}</p>
          </section>

          {billingOn && (
            <section className="co-card">
              <h2 className="co-h-plain">¿Qué documento necesitas?</h2>
              <div className="doc-choice" role="radiogroup" aria-label="Documento de la compra">
                <button type="button" role="radio" aria-checked={!wantsInvoice} className={`pay-m ${!wantsInvoice ? 'on' : ''}`} onClick={() => setWantsInvoice(false)}>
                  <Icon name="list" size={22} />
                  <strong>Comprobante de compra</strong>
                  <span className="faint">Te llega a tu correo apenas se confirme el pago.</span>
                </button>
                <button type="button" role="radio" aria-checked={wantsInvoice} className={`pay-m ${wantsInvoice ? 'on' : ''}`}
                  onClick={() => { setWantsInvoice(true); if (!billing.email && email.trim()) setBilling(b => ({ ...b, email: email.trim(), name: b.name || name.trim() })) }}>
                  <Icon name="shield" size={22} />
                  <strong>Factura electrónica</strong>
                  <span className="faint">Con tu cédula o NIT. Te llega aparte, a tu correo.</span>
                </button>
              </div>
              {wantsInvoice && (
                <div className="stack">
                  <div className="grid-2">
                    <Field label="Tipo de documento">
                      <select className="select" value={billing.docType} onChange={e => setBilling({ ...billing, docType: e.target.value as Billing['docType'] })}>
                        {DOC_TYPES.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
                      </select>
                    </Field>
                    <Field label="Número de documento">
                      <input className="input" inputMode={billing.docType === 'PP' ? 'text' : 'numeric'} value={billing.docNumber} onChange={e => setBilling({ ...billing, docNumber: e.target.value })} />
                    </Field>
                  </div>
                  <Field label={billing.docType === 'NIT' ? 'Razón social' : 'Nombre completo'}>
                    <input className="input" value={billing.name} onChange={e => setBilling({ ...billing, name: e.target.value })} />
                  </Field>
                  <Field label="Correo para la factura" error={errors.billing}>
                    <input className="input" type="email" value={billing.email} onChange={e => setBilling({ ...billing, email: e.target.value })} />
                  </Field>
                </div>
              )}
            </section>
          )}

          <section className="co-card">
            <h2 className="co-h"><span>3</span> Pago</h2>
            {(
              <div className="pay-methods pay-two" role="radiogroup" aria-label="Medio de pago">
                {METHODS.filter(m => m.id !== 'contraentrega' || catalog.settings.codEnabled).map(m => (
                  <button type="button" key={m.id} role="radio" aria-checked={method === m.id} className={`pay-m ${method === m.id ? 'on' : ''}`} onClick={() => setMethod(m.id)}>
                    <Icon name={m.icon} size={22} />
                    <strong>{m.label}</strong>
                    <span className="faint">{m.text}</span>
                  </button>
                ))}
              </div>
            )}
            {method === 'contraentrega'
              ? <p className="co-secure"><Icon name="truck" size={16} /> Le pagas {money(total)} al domiciliario cuando te entregue el pedido.</p>
              : <p className="co-secure"><Icon name="shield" size={16} /> Al continuar te llevamos a Wompi, de Bancolombia. No guardamos los datos de tu tarjeta.</p>}
          </section>
        </div>

        <aside className="co-side">
          <div className="co-summary">
            <div className="sum-head">
              <h2 className="display">Tu <em>pedido</em></h2>
              <span className="sum-count">{count} {count === 1 ? 'producto' : 'productos'}</span>
            </div>
            <ul className="sum-list">
              {lines.map(l => {
                const p = catalog.products.find(x => x.id === l.productId)!
                return (
                  <li key={`${l.productId}:${l.presentationId}`}>
                    <div className="sum-thumb"><ProductImage product={p} /></div>
                    <div className="sum-name">
                      <strong>{l.name}</strong>
                      <span>{amountLabel(l.presentation, l.qty)}</span>
                      <Stepper small min={0} value={l.qty} onChange={v => cart.setQty(l.productId, l.presentationId, v)} />
                    </div>
                    <span className="num sum-price">{money(l.qty * l.unit)}</span>
                  </li>
                )
              })}
            </ul>
            <FreeDeliveryBar subtotal={subtotal} dark />
            <dl className="sum-totals">
              <div><dt>Subtotal</dt><dd className="num">{money(subtotal)}</dd></div>
              <div><dt>Domicilio{zone ? ` · ${zone.name}` : ''}</dt><dd className="num">{zone ? (delivery === 0 ? 'Gratis' : money(delivery)) : 'Elige tu zona'}</dd></div>
              <div className="sum-total"><dt>Total</dt><dd className="num">{money(shownTotal)}</dd></div>
            </dl>
            <label className={`sum-accept ${liveErrors.terms ? 'is-wrong' : ''}`}>
              <input type="checkbox" checked={accepted} onChange={ev => { setAccepted(ev.target.checked); if (ev.target.checked) setErrors(({ terms: _t, ...rest }) => rest) }} />
              <span>Acepto los <Link to="/terminos" target="_blank">términos y condiciones</Link> y autorizo el tratamiento de mis datos según la <Link to="/privacidad" target="_blank">política de privacidad</Link>.</span>
            </label>
            {liveErrors.terms && <p className="sum-accept-err">{liveErrors.terms}</p>}
            {fail && <p className="co-fail"><Icon name="alert" size={17} /> {fail}</p>}
            <SendButton phase={phase} className="btn-accent btn-lg btn-block" disabled={busy || !catalog.settings.open}
              doneLabel={method === 'contraentrega' ? 'Pedido recibido' : 'Listo, vamos a pagar'}>
              {method === 'contraentrega' ? <>Hacer pedido · {money(total)}</> : <>Pagar {money(total)}</>}
            </SendButton>
            {!catalog.settings.open && <p className="sum-closed">La tienda no está recibiendo pedidos en este momento.</p>}
            <ul className="sum-trust">
              <li><Icon name="snow" size={15} /> Llega en frío</li>
              <li><Icon name="shield" size={15} /> Pago seguro</li>
              <li><Icon name="heart" size={15} /> Hecho con cariño</li>
            </ul>
          </div>
        </aside>
      </form>

      <Sheet open={!!pending} onClose={() => setPending(null)} title="Pasarela de prueba">
        {pending && (
          <div className="demo-pay">
            <p className="demo-note">
              <Icon name="alert" size={17} />
              <span>Esto es una simulación para mostrar la tienda. Cuando se conecte Wompi, aquí se abre el pago real.</span>
            </p>
            <div className="demo-amount">
              <span className="faint">Total a pagar</span>
              <strong className="num">{money(pending.total)}</strong>
              <span className="faint">Pedido #{pending.num} · Wompi</span>
            </div>
            <button className="btn btn-primary btn-lg btn-block" disabled={busy} onClick={() => settle(true)}>
              {busy ? <Spinner /> : 'Aprobar pago'}
            </button>
            <button className="btn btn-ghost btn-block" disabled={busy} onClick={() => settle(false)}>Simular pago rechazado</button>
          </div>
        )}
      </Sheet>
    </div>
  )
}
