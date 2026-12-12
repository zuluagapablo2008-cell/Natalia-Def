import { useState } from 'react'
import { useSnapshot, useStore } from '../data/hooks.tsx'
import { money, uid } from '../domain/util.ts'
import type { Zone } from '../domain/types.ts'
import { Icon } from '../ui/Icon.tsx'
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

export function Delivery() {
  const { catalog } = useSnapshot()
  const [zone, setZone] = useState<{ z: Zone; isNew: boolean } | null>(null)
  const zones = catalog.zones.slice().sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="display page-title">Domicilios</h1>
          <p className="faint">Zonas de entrega y el valor del domicilio en cada una.</p>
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

        <section className="panel stack">
          <h2 className="panel-title">Cómo funcionan las entregas</h2>
          <ol className="dv-steps">
            <li>Abre el pedido en <strong>Pedidos</strong>.</li>
            <li>Toca <strong>Enviar por WhatsApp</strong> en el enlace para el domiciliario y mándaselo a quien lo vaya a llevar.</li>
            <li>Con ese enlace ve solo ese pedido: a dónde va, qué lleva y cuánto cobrar si es contra entrega.</li>
            <li>Marca cuando sale y cuando entrega, y tú lo ves aquí al instante.</li>
          </ol>
          <p className="faint small">No necesitas saber quién es el domiciliario. Si mandaste el enlace a la persona equivocada, cámbialo desde el pedido y el anterior deja de funcionar.</p>
        </section>
      </div>

      {zone && <ZoneSheet key={zone.z.id} zone={zone.z} isNew={zone.isNew} onClose={() => setZone(null)} />}
    </div>
  )
}
