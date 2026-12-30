import { useMemo, useState, type ReactNode } from 'react'
import { useSnapshot, useStore } from '../data/hooks.tsx'
import { sellable } from '../domain/pricing.ts'
import { money } from '../domain/util.ts'
import type { Settings } from '../domain/types.ts'
import { Icon } from '../ui/Icon.tsx'
import { Field, Spinner, Toggle } from '../ui/kit.tsx'
import { useToast } from '../ui/toast.tsx'
import { setSoundOn, soundOn } from './prefs.ts'
import { paymentsAreReal } from '../data/payments.ts'

/** Lo que se edita en el formulario. "Recibir pedidos" se guarda aparte, al instante. */
type Form = Omit<Settings, 'open' | 'demoPayments'>
const KEYS: (keyof Form)[] = [
  'storeName', 'tagline', 'city', 'address', 'whatsapp', 'email', 'hours', 'instagram', 'facebook', 'tiktok',
  'notice', 'heroTitle', 'heroText', 'heroProductId', 'closedMessage', 'minOrder', 'freeDeliveryFrom',
  'lowStockDefault', 'sellWithoutStock', 'policies', 'billingEnabled', 'codEnabled',
]

const localPhone = (p: string) => (p.startsWith('57') && p.length === 12 ? p.slice(2) : p)
const fullPhone = (p: string) => { const d = p.replace(/\D/g, ''); return d.length === 10 ? `57${d}` : d }
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function pick(s: Settings): Form {
  const f = Object.fromEntries(KEYS.map(k => [k, s[k]])) as Form
  return { ...f, whatsapp: localPhone(s.whatsapp) }
}

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="panel stack">
      <div className="set-head">
        <h2 className="panel-title">{title}</h2>
        {text && <p className="faint small">{text}</p>}
      </div>
      {children}
    </section>
  )
}

function MoneyField({ label, hint, value, onChange }: { label: string; hint?: string; value: number; onChange: (n: number) => void }) {
  return (
    <Field label={label} hint={hint}>
      <div className="input-money">
        <input className="input num" inputMode="numeric" value={value ? value.toLocaleString('es-CO') : ''} placeholder="0"
          onChange={e => onChange(Number(e.target.value.replace(/\D/g, '')) || 0)} />
      </div>
    </Field>
  )
}

function Switch({ title, text, checked, onChange }: { title: string; text: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="pf-switch set-switch">
      <div><strong>{title}</strong><span className="faint small">{text}</span></div>
      <Toggle label={title} checked={checked} onChange={onChange} />
    </div>
  )
}

function PasswordSection() {
  const store = useStore()
  const toast = useToast()
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [busy, setBusy] = useState(false)
  const problem = a.length > 0 && a.length < 8 ? 'Usa al menos 8 caracteres' : b && a !== b ? 'Las dos contraseñas no coinciden' : ''
  const save = async () => {
    setBusy(true)
    try { await store.changePassword(a); setA(''); setB(''); toast('Contraseña cambiada') } catch (e) { toast(e instanceof Error ? e.message : 'No se pudo cambiar') }
    setBusy(false)
  }
  return (
    <Section title="Tu cuenta" text="Cambia la contraseña con la que entras al panel.">
      <div className="grid-2">
        <Field label="Contraseña nueva"><input className="input" type="password" autoComplete="new-password" value={a} onChange={e => setA(e.target.value)} /></Field>
        <Field label="Repítela" error={problem || undefined}><input className="input" type="password" autoComplete="new-password" value={b} onChange={e => setB(e.target.value)} /></Field>
      </div>
      <div><button className="btn btn-ghost" disabled={busy || !a || a !== b || a.length < 8} onClick={save}>{busy ? <Spinner /> : 'Cambiar contraseña'}</button></div>
    </Section>
  )
}

export function SettingsPage() {
  const store = useStore()
  const toast = useToast()
  const { catalog, orders } = useSnapshot()
  const s = catalog.settings
  const [saved, setSaved] = useState<Form>(() => pick(s))
  const [form, setForm] = useState<Form>(saved)
  const [busy, setBusy] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [sound, setSound] = useState(soundOn())

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => ({ ...f, [k]: v }))
  const changed = KEYS.filter(k => form[k] !== saved[k])
  const products = useMemo(() => catalog.products.filter(p => sellable(p, catalog)).sort((a, b) => a.name.localeCompare(b.name)), [catalog])
  const pendingInvoices = orders.filter(o => o.payment.status === 'aprobado' && o.invoice.status === 'pendiente').length

  const errors: Partial<Record<keyof Form, string>> = {}
  if (!form.storeName.trim()) errors.storeName = 'Escribe el nombre de la tienda'
  if (form.email.trim() && !EMAIL.test(form.email.trim())) errors.email = 'Revisa el correo'
  if (form.whatsapp.replace(/\D/g, '').length < 10) errors.whatsapp = 'Escribe un celular de 10 números'
  const valid = Object.keys(errors).length === 0

  const save = async () => {
    if (!valid) { toast('Revisa los campos marcados en rojo'); return }
    setBusy(true)
    const patch: Partial<Settings> = {}
    for (const k of changed) {
      const v = form[k]
      ;(patch as Record<string, unknown>)[k] = typeof v === 'string' && k !== 'heroProductId' ? v.trim() : v
    }
    if ('whatsapp' in patch) patch.whatsapp = fullPhone(form.whatsapp)
    try {
      await store.updateSettings(patch)
      setSaved(form)
      toast('Ajustes guardados')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudieron guardar')
    }
    setBusy(false)
  }

  const setOpen = async (v: boolean) => {
    try {
      await store.updateSettings({ open: v })
      toast(v ? 'La tienda ya recibe pedidos' : 'La tienda dejó de recibir pedidos')
    } catch (e) { toast(e instanceof Error ? e.message : 'No se pudo guardar') }
  }

  const text = (k: keyof Form, label: string, opts: { hint?: string; max?: number; placeholder?: string; type?: string } = {}) => (
    <Field label={label} hint={opts.hint} error={errors[k]}>
      <input className="input" type={opts.type ?? 'text'} maxLength={opts.max} placeholder={opts.placeholder}
        value={String(form[k] ?? '')} onChange={e => set(k, e.target.value as never)} />
    </Field>
  )

  return (
    <div className="page set-page">
      <div className="page-head">
        <div>
          <h1 className="display page-title">Ajustes</h1>
          <p className="faint">Lo que ven tus clientes y cómo funciona tu tienda.</p>
        </div>
      </div>

      <section className="panel">
        <div className={`open-card ${s.open ? 'on' : ''}`}>
          <div>
            <strong>{s.open ? 'La tienda está recibiendo pedidos' : 'La tienda está cerrada'}</strong>
            <span className="faint small">{s.open ? 'Apágalo si te quedas sin domiciliarios o cierras por un día.' : 'Los clientes ven el catálogo pero no pueden pagar.'}</span>
          </div>
          <Toggle label="Recibir pedidos" checked={s.open} onChange={setOpen} />
        </div>
      </section>

      <Section title="Datos de la tienda" text="Aparecen en el encabezado, en el pie de página y en los mensajes de WhatsApp.">
        <div className="grid-2">
          {text('storeName', 'Nombre de la tienda', { max: 60 })}
          {text('tagline', 'Frase corta', { max: 80, hint: 'Sale sobre el título de la portada' })}
        </div>
        <div className="grid-2">
          {text('whatsapp', 'WhatsApp', { type: 'tel', hint: 'Aquí te escriben los clientes', placeholder: '300 000 0000' })}
          {text('email', 'Correo', { type: 'email', max: 120, hint: 'Opcional' })}
        </div>
        <div className="grid-2">
          {text('city', 'Ciudad', { max: 60 })}
          {text('address', 'Dirección del local', { max: 160, hint: 'Opcional, si atiendes en un lugar' })}
        </div>
        {text('hours', 'Horario de entregas', { max: 120 })}
      </Section>

      <Section title="Redes sociales" text="Escribe el usuario, como @gomarket, o el enlace completo. Las vacías no se muestran.">
        <div className="grid-3">
          {text('instagram', 'Instagram', { max: 200 })}
          {text('facebook', 'Facebook', { max: 200 })}
          {text('tiktok', 'TikTok', { max: 200 })}
        </div>
      </Section>

      <Section title="Portada" text="Lo primero que ve el cliente al entrar.">
        {text('notice', 'Mensaje de la barra superior', { max: 200, hint: 'Déjalo vacío para no mostrar nada' })}
        {text('heroTitle', 'Título grande', { max: 120, hint: 'Lo que pongas entre asteriscos sale en cursiva coral, por ejemplo Cocina *como en el mar,* sin salir de casa' })}
        <Field label="Texto debajo del título">
          <textarea className="textarea set-short" maxLength={240} value={form.heroText} onChange={e => set('heroText', e.target.value)} />
        </Field>
        <Field label="Producto de la imagen principal" hint="Si no eliges, se usa el primer destacado">
          <select className="select" value={form.heroProductId ?? ''} onChange={e => set('heroProductId', e.target.value || null)}>
            <option value="">El primer destacado</option>
            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        {text('closedMessage', 'Mensaje cuando la tienda está cerrada', { max: 200, placeholder: 'En este momento no estamos recibiendo pedidos' })}
      </Section>

      <Section title="Formas de pago" text="El cliente elige al pagar.">
        <div className="set-pay">
          <Icon name="card" size={20} />
          <div>
            <strong>Pago en línea con Wompi</strong>
            <span className="faint small">{paymentsAreReal
              ? 'Conectado. El cliente paga con tarjeta, PSE, Nequi o Bancolombia.'
              : 'Todavía no está conectado. Mientras tanto, los pagos en línea son de prueba y no cobran.'}</span>
          </div>
        </div>
        <Switch title="Pago contra entrega" checked={form.codEnabled} onChange={v => set('codEnabled', v)}
          text="El cliente paga en efectivo o transferencia al recibir. El domiciliario ve cuánto cobrar y marca cómo le pagaron." />
      </Section>

      <Section title="Pedidos y domicilios" text="El valor de cada zona se cambia en la pestaña Domicilios.">
        <div className="grid-2">
          <MoneyField label="Pedido mínimo" hint="0 para no tener mínimo" value={form.minOrder} onChange={n => set('minOrder', n)} />
          <MoneyField label="Domicilio gratis desde" hint={form.freeDeliveryFrom ? `Pedidos de ${money(form.freeDeliveryFrom)} o más no pagan domicilio` : '0 para cobrar siempre el domicilio'} value={form.freeDeliveryFrom} onChange={n => set('freeDeliveryFrom', n)} />
        </div>
      </Section>

      <Section title="Inventario">
        <Field label="Avisar cuando queden" hint="Para los productos que empiezas a controlar. Cada uno se puede cambiar en Inventario.">
          <input className="input num set-num" inputMode="numeric" value={String(form.lowStockDefault)} onChange={e => set('lowStockDefault', Number(e.target.value.replace(/\D/g, '')) || 0)} />
        </Field>
        <Switch title="Vender aunque el inventario esté en cero" checked={form.sellWithoutStock} onChange={v => set('sellWithoutStock', v)}
          text="Si está apagado, lo agotado sale como Agotado y no se puede comprar." />
      </Section>

      <Section title="Facturación electrónica" text="Hoy no necesitas facturar, pero la tienda ya está lista para cuando te toque.">
        <Switch title="Pedir datos de factura en el pago" checked={form.billingEnabled} onChange={v => set('billingEnabled', v)}
          text="El cliente que quiera factura escribe su documento, nombre y correo. El pedido llega marcado y tú lo marcas como emitida." />
        <div className="set-info">
          <Icon name="alert" size={17} />
          <span>
            {pendingInvoices > 0 ? <><strong>{pendingInvoices} {pendingInvoices === 1 ? 'factura pendiente' : 'facturas pendientes'}.</strong> </> : null}
            Mientras tanto, la factura se hace en el programa de facturación que uses, con los datos que trae cada pedido. Cuando estés obligada a facturar, se conecta la tienda con un proveedor autorizado por la DIAN para que se emita sola.
          </span>
        </div>
      </Section>

      <Section title="Correos al cliente" text="Al cliente le llegan dos correos: el comprobante de compra cuando se aprueba el pago, y un aviso cuando el domiciliario marca el pedido como entregado.">
        <div className="set-info">
          <Icon name="alert" size={17} />
          <span>Los correos se activan cuando la tienda tenga su dominio propio, como pedidos@tumarca.co. Mientras tanto, los pedidos funcionan igual.</span>
        </div>
      </Section>

      <Section title="Envíos y devoluciones" text="Se muestra en una página propia, con enlace en el pie de la tienda.">
        <textarea className="textarea set-long" maxLength={4000} value={form.policies} onChange={e => set('policies', e.target.value)}
          placeholder="Por ejemplo cuándo entregas, cómo viajan los productos y qué pasa si algo llega mal" />
      </Section>

      <Section title="Este celular o computador">
        <Switch title="Sonido de pedidos nuevos" checked={sound} onChange={v => { setSound(v); setSoundOn(v) }}
          text="Solo cambia en este aparato. Útil si tienes el panel abierto en varios." />
      </Section>

      {store.backend === 'supabase' && <PasswordSection />}

      {store.backend === 'supabase' && s.demoPayments && paymentsAreReal && (
        <section className="panel">
          <h2 className="panel-title">Pagos de prueba todavía activos</h2>
          <p className="faint">Wompi ya está conectado. Antes de abrir al público hay que apagar los pagos de prueba en Supabase.</p>
        </section>
      )}

      {store.backend === 'local' && (
        <section className="panel">
          <h2 className="panel-title">Demostración</h2>
          <p className="faint">Vuelve a los productos, zonas y pedidos de ejemplo. Se borra lo que hayas creado en este navegador.</p>
          {confirmReset ? (
            <div className="od-confirm">
              <span>¿Seguro?</span>
              <button className="btn btn-danger btn-sm" onClick={async () => { await store.resetDemo(); setConfirmReset(false); toast('Datos de ejemplo restaurados') }}>Sí, restablecer</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirmReset(false)}>No</button>
            </div>
          ) : (
            <button className="btn btn-ghost" onClick={() => setConfirmReset(true)}><Icon name="trash" size={17} /> Restablecer datos de ejemplo</button>
          )}
        </section>
      )}

      {changed.length > 0 && (
        <div className="set-bar">
          <span>{changed.length === 1 ? '1 cambio sin guardar' : `${changed.length} cambios sin guardar`}</span>
          <button className="btn btn-ghost btn-sm" onClick={() => setForm(saved)}>Descartar</button>
          <button className="btn btn-accent btn-sm" disabled={busy} onClick={save}>{busy ? <Spinner /> : 'Guardar cambios'}</button>
        </div>
      )}
    </div>
  )
}
