import { useState } from 'react'
import { useSnapshot, useStore } from '../data/hooks.tsx'
import type { Settings } from '../domain/types.ts'
import { Icon } from '../ui/Icon.tsx'
import { Field, Toggle } from '../ui/kit.tsx'
import { useToast } from '../ui/toast.tsx'

export function SettingsPage() {
  const store = useStore()
  const toast = useToast()
  const { catalog } = useSnapshot()
  const s = catalog.settings
  const local = s.whatsapp.startsWith('57') && s.whatsapp.length === 12 ? s.whatsapp.slice(2) : s.whatsapp
  const [form, setForm] = useState({ notice: s.notice, hours: s.hours, minOrder: s.minOrder, whatsapp: local })
  const [confirmReset, setConfirmReset] = useState(false)
  const dirty = form.notice !== s.notice || form.hours !== s.hours || form.minOrder !== s.minOrder || form.whatsapp !== local

  const save = async () => {
    const wa = form.whatsapp.replace(/\D/g, '')
    const patch: Partial<Settings> = { notice: form.notice.trim(), hours: form.hours.trim(), minOrder: form.minOrder, whatsapp: wa.length === 10 ? `57${wa}` : wa }
    await store.updateSettings(patch)
    toast('Ajustes guardados')
  }

  const setOpen = async (v: boolean) => {
    await store.updateSettings({ open: v })
    toast(v ? 'La tienda ya recibe pedidos' : 'La tienda dejó de recibir pedidos')
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="display page-title">Ajustes</h1>
          <p className="faint">Lo que ven tus clientes en la tienda.</p>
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

      <section className="panel stack">
        <Field label="Mensaje de la barra superior" hint="Déjalo vacío para no mostrar nada">
          <input className="input" value={form.notice} onChange={e => setForm({ ...form, notice: e.target.value })} />
        </Field>
        <Field label="Horario de entregas">
          <input className="input" value={form.hours} onChange={e => setForm({ ...form, hours: e.target.value })} />
        </Field>
        <div className="grid-2">
          <Field label="Pedido mínimo" hint="0 para no tener mínimo">
            <div className="input-money"><input className="input num" inputMode="numeric" value={form.minOrder ? form.minOrder.toLocaleString('es-CO') : ''} placeholder="0"
              onChange={e => setForm({ ...form, minOrder: Number(e.target.value.replace(/\D/g, '')) || 0 })} /></div>
          </Field>
          <Field label="WhatsApp de la tienda" hint="Aquí escriben los clientes">
            <input className="input" type="tel" value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} />
          </Field>
        </div>
        <div><button className="btn btn-primary" disabled={!dirty} onClick={save}>Guardar cambios</button></div>
      </section>

      {store.backend === 'supabase' && s.demoPayments && (
        <section className="panel">
          <h2 className="panel-title">Pagos de prueba activos</h2>
          <p className="faint">Los pedidos se aprueban sin cobrar, para probar la tienda. Se apagan al conectar Wompi, antes de abrir al público.</p>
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
    </div>
  )
}
