import { useState } from 'react'
import { whatsappLink } from '../brand.ts'
import { useSnapshot, useStore } from '../data/hooks.tsx'
import { courierLink } from '../domain/orders.ts'
import { money, uid } from '../domain/util.ts'
import type { Courier, Zone } from '../domain/types.ts'
import { Icon, WhatsAppIcon } from '../ui/Icon.tsx'
import { Field, Sheet } from '../ui/kit.tsx'
import { useToast } from '../ui/toast.tsx'

function digits(s: string) { return Number(s.replace(/\D/g, '')) || 0 }

function ZoneSheet({ zone, isNew, onClose }: { zone: Zone; isNew: boolean; onClose: () => void }) {
  const store = useStore()
  const toast = useToast()
  const [name, setName] = useState(zone.name)
  const [fee, setFee] = useState(zone.fee)
  const ok = name.trim().length > 0
  const save = async () => { await store.saveZone({ ...zone, name: name.trim(), fee }); toast('Zona guardada'); onClose() }
  const remove = async () => { await store.deleteZone(zone.id); toast('Zona borrada'); onClose() }
  return (
    <Sheet open onClose={onClose} title={isNew ? 'Nueva zona' : 'Editar zona'}
      footer={<>
        {!isNew && <button className="btn btn-ghost" onClick={remove}><Icon name="trash" size={17} /> Borrar</button>}
        <button className="btn btn-primary od-next" disabled={!ok} onClick={save}>Guardar</button>
      </>}>
      <div className="stack">
        <Field label="Nombre de la zona" hint="Así la ve el cliente al pagar"><input className="input" autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Ej. El Poblado" /></Field>
        <Field label="Valor del domicilio">
          <div className="input-money"><input className="input num" inputMode="numeric" value={fee ? fee.toLocaleString('es-CO') : ''} placeholder="0" onChange={e => setFee(digits(e.target.value))} /></div>
        </Field>
      </div>
    </Sheet>
  )
}

function CourierSheet({ courier, isNew, onClose }: { courier: Courier; isNew: boolean; onClose: () => void }) {
  const store = useStore()
  const toast = useToast()
  const local = courier.phone.startsWith('57') && courier.phone.length === 12 ? courier.phone.slice(2) : courier.phone
  const [name, setName] = useState(courier.name)
  const [phone, setPhone] = useState(local)
  const clean = phone.replace(/\D/g, '')
  const ok = name.trim().length > 0 && clean.length >= 10
  const save = async () => {
    await store.saveCourier({ ...courier, name: name.trim(), phone: clean.length === 10 ? `57${clean}` : clean })
    toast('Domiciliario guardado')
    onClose()
  }
  const remove = async () => { await store.deleteCourier(courier.id); toast('Domiciliario borrado'); onClose() }
  const { catalog } = useSnapshot()
  const live = catalog.couriers.find(c => c.id === courier.id)
  const link = live?.token ? courierLink(live.token) : ''
  const [confirmRenew, setConfirmRenew] = useState(false)
  const invite = `Hola ${live?.name ?? ''}, este es tu enlace para ver y marcar tus entregas de ${catalog.settings.storeName}. Guárdalo y no lo compartas: ${link}`
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast('Enlace copiado') } catch { toast('No se pudo copiar') }
  }
  const renew = async () => {
    try { await store.renewCourierLink(courier.id); toast('Enlace nuevo listo. El anterior ya no funciona.') } catch (e) { toast(e instanceof Error ? e.message : 'No se pudo cambiar') }
    setConfirmRenew(false)
  }
  return (
    <Sheet open onClose={onClose} title={isNew ? 'Nuevo domiciliario' : 'Editar domiciliario'}
      footer={<>
        {!isNew && <button className="btn btn-ghost" onClick={remove}><Icon name="trash" size={17} /> Borrar</button>}
        <button className="btn btn-primary od-next" disabled={!ok} onClick={save}>Guardar</button>
      </>}>
      <div className="stack">
        <Field label="Nombre"><input className="input" autoFocus value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label="Celular con WhatsApp" hint="A este número le llegan los datos de cada entrega">
          <input className="input" type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="300 000 0000" />
        </Field>
        {!isNew && link && (
          <div className="dv-link">
            <div className="dv-link-head">
              <strong>Enlace de entregas</strong>
              <span className="faint small">Con este enlace ve sus pedidos y marca cuando sale y cuando entrega. No necesita contraseña.</span>
            </div>
            <code className="dv-url">{link}</code>
            <div className="dv-link-actions">
              <a className="btn btn-wa btn-sm" href={whatsappLink(invite, live!.phone)} target="_blank" rel="noreferrer"><WhatsAppIcon size={16} /> Enviárselo</a>
              <button className="btn btn-ghost btn-sm" onClick={copy}>Copiar</button>
              {confirmRenew ? (
                <span className="od-confirm">
                  <span>El enlace actual deja de funcionar.</span>
                  <button className="btn btn-danger btn-sm" onClick={renew}>Cambiar</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setConfirmRenew(false)}>No</button>
                </span>
              ) : <button className="btn btn-ghost btn-sm" onClick={() => setConfirmRenew(true)}>Cambiar enlace</button>}
            </div>
          </div>
        )}
        {isNew && <p className="faint small">Al guardarlo le creamos un enlace para que vea y marque sus entregas.</p>}
      </div>
    </Sheet>
  )
}

export function Delivery() {
  const { catalog, orders } = useSnapshot()
  const [zone, setZone] = useState<{ z: Zone; isNew: boolean } | null>(null)
  const [courier, setCourier] = useState<{ c: Courier; isNew: boolean } | null>(null)
  const zones = catalog.zones.slice().sort((a, b) => a.name.localeCompare(b.name))
  const active = (id: string) => orders.filter(o => o.courierId === id && o.status === 'enviado').length

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="display page-title">Domicilios</h1>
          <p className="faint">Zonas con su valor de envío y las personas que entregan.</p>
        </div>
      </div>

      <div className="two-col">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Zonas de entrega</h2>
            <button className="btn btn-primary btn-sm" onClick={() => setZone({ z: { id: uid(), name: '', fee: 0 }, isNew: true })}><Icon name="plus" size={16} /> Nueva zona</button>
          </div>
          <ul className="rows">
            {zones.map(z => (
              <li key={z.id} className="row row-click" onClick={() => setZone({ z, isNew: false })}>
                <Icon name="pin" size={18} className="faint" />
                <div className="row-main"><strong>{z.name}</strong></div>
                <strong className="num">{money(z.fee)}</strong>
                <Icon name="right" size={18} className="faint" />
              </li>
            ))}
            {!zones.length && <li className="row faint">Sin zonas. El cliente no podrá pagar hasta que agregues al menos una.</li>}
          </ul>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Domiciliarios</h2>
            <button className="btn btn-primary btn-sm" onClick={() => setCourier({ c: { id: uid(), name: '', phone: '' }, isNew: true })}><Icon name="plus" size={16} /> Nuevo</button>
          </div>
          <ul className="rows">
            {catalog.couriers.map(c => (
              <li key={c.id} className="row row-click" onClick={() => setCourier({ c, isNew: false })}>
                <span className="avatar">{c.name.slice(0, 1).toUpperCase()}</span>
                <div className="row-main"><strong>{c.name}</strong><span className="faint small">{c.phone.replace(/^57/, '')}</span></div>
                {active(c.id) > 0 && <span className="badge badge-enviado">{active(c.id)} en camino</span>}
                <Icon name="right" size={18} className="faint" />
              </li>
            ))}
            {!catalog.couriers.length && <li className="row faint">Agrega a quien hace las entregas para asignarle pedidos.</li>}
          </ul>
          <p className="panel-note faint small">Cada domiciliario tiene un enlace privado donde ve los pedidos que le asignes, y marca cuando sale y cuando entrega. Ábrelo para enviárselo por WhatsApp.</p>
        </section>
      </div>

      {zone && <ZoneSheet key={zone.z.id} zone={zone.z} isNew={zone.isNew} onClose={() => setZone(null)} />}
      {courier && <CourierSheet key={courier.c.id} courier={courier.c} isNew={courier.isNew} onClose={() => setCourier(null)} />}
    </div>
  )
}
