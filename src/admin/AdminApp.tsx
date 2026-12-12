import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { DEMO_LOGIN } from '../data/localStore.ts'
import { useSnapshot, useStore } from '../data/hooks.tsx'
import { isConfirmed } from '../domain/orders.ts'
import { Icon, type IconName } from '../ui/Icon.tsx'
import { Field, Spinner } from '../ui/kit.tsx'
import { Logo } from '../ui/Logo.tsx'
import { inPreview, previewGo } from '../preview/nav.ts'
import { Delivery } from './Delivery.tsx'
import { Inventory } from './Inventory.tsx'
import { soundOn } from './prefs.ts'
import { Orders } from './Orders.tsx'
import { Products } from './Products.tsx'
import { Reports } from './Reports.tsx'
import { SettingsPage } from './Settings.tsx'

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/pedidos', label: 'Pedidos', icon: 'list' },
  { to: '/productos', label: 'Productos', icon: 'tag' },
  { to: '/inventario', label: 'Inventario', icon: 'box' },
  { to: '/domicilios', label: 'Domicilios', icon: 'truck' },
  { to: '/reportes', label: 'Reportes', icon: 'chart' },
  { to: '/ajustes', label: 'Ajustes', icon: 'settings' },
]

function Login({ error: connError }: { error: string | null }) {
  const store = useStore()
  const demo = store.backend === 'local'
  const [email, setEmail] = useState(demo ? DEMO_LOGIN.email : '')
  const [password, setPassword] = useState(demo ? DEMO_LOGIN.password : '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try { await store.signIn(email, password) } catch (err) { setError(err instanceof Error ? err.message : 'No se pudo entrar.') }
    setBusy(false)
  }

  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        <Logo />
        <div>
          <h1 className="display login-title">Panel de la tienda</h1>
          <p className="muted">Entra para ver tus pedidos y manejar tus productos.</p>
        </div>
        <Field label="Correo"><input className="input" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></Field>
        <Field label="Contraseña"><input className="input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
        {(error || connError) && <p className="field-msg">{error || connError}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? <Spinner /> : 'Entrar'}</button>
        {demo && <p className="login-demo">Demostración: el correo y la contraseña ya están escritos.</p>}
      </form>
    </div>
  )
}

/** Suena y cambia el título de la pestaña cuando entra un pedido pagado. */
function useNewOrderAlert(newCount: number, latestNum: number, storeName: string) {
  const last = useRef(latestNum)
  useEffect(() => {
    document.title = newCount ? `(${newCount}) Pedidos nuevos · ${storeName}` : `Panel · ${storeName}`
  }, [newCount, storeName])
  useEffect(() => {
    if (latestNum > last.current) {
      last.current = latestNum
      if (!soundOn()) return
      try {
        const ctx = new AudioContext()
        ;[880, 1320].forEach((f, i) => {
          const o = ctx.createOscillator()
          const g = ctx.createGain()
          o.frequency.value = f
          g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18)
          g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.18 + 0.02)
          g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.35)
          o.connect(g).connect(ctx.destination)
          o.start(ctx.currentTime + i * 0.18)
          o.stop(ctx.currentTime + i * 0.18 + 0.4)
        })
      } catch { /* el navegador no deja sonar sin interacción */ }
    }
  }, [latestNum])
}

export function AdminApp() {
  const snap = useSnapshot()
  const store = useStore()
  const paid = snap.orders.filter(isConfirmed)
  const newCount = paid.filter(o => o.status === 'recibido').length
  useNewOrderAlert(newCount, paid[0]?.num ?? 0, snap.catalog.settings.storeName)

  if (!snap.ready) return <div className="login"><Spinner /></div>
  if (!snap.authorized) return <Login error={snap.error} />

  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-brand"><Logo light /></div>
        <nav className="adm-nav">
          {TABS.map(t => (
            <NavLink key={t.to} to={t.to}>
              <Icon name={t.icon} size={19} />
              <span>{t.label}</span>
              {t.to === '/pedidos' && newCount > 0 && <span className="adm-pill">{newCount}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="adm-side-foot">
          <a href="/" target="_blank" rel="noreferrer" onClick={e => { if (inPreview()) { e.preventDefault(); previewGo('tienda') } }}><Icon name="external" size={18} /> Ver tienda</a>
          <button onClick={() => store.signOut()}><Icon name="logout" size={18} /> Salir</button>
        </div>
      </aside>

      <div className="adm-body">
        <header className="adm-top">
          <Logo />
          <div className="adm-top-actions">
            <span className={`adm-status ${snap.catalog.settings.open ? 'on' : ''}`}>{snap.catalog.settings.open ? 'Tienda abierta' : 'Tienda cerrada'}</span>
            <a className="icon-btn" href="/" target="_blank" rel="noreferrer" aria-label="Ver tienda" onClick={e => { if (inPreview()) { e.preventDefault(); previewGo('tienda') } }}><Icon name="external" /></a>
          </div>
        </header>
        {store.backend === 'local' && (
          <div className="adm-demo">
            <Icon name="alert" size={16} />
            <span>Modo demostración. Los datos se guardan solo en este navegador. Haz un pedido en la tienda y míralo llegar aquí.</span>
          </div>
        )}
        <main className="adm-main">
          <Routes>
            <Route path="/" element={<Navigate to="/pedidos" replace />} />
            <Route path="/pedidos" element={<Orders />} />
            <Route path="/productos" element={<Products />} />
            <Route path="/inventario" element={<Inventory />} />
            <Route path="/domicilios" element={<Delivery />} />
            <Route path="/reportes" element={<Reports />} />
            <Route path="/ajustes" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/pedidos" replace />} />
          </Routes>
        </main>
      </div>

      <nav className="adm-tabbar">
        {TABS.map(t => (
          <NavLink key={t.to} to={t.to}>
            <span className="adm-tab-icon">
              <Icon name={t.icon} size={21} />
              {t.to === '/pedidos' && newCount > 0 && <span className="adm-dot">{newCount}</span>}
            </span>
            <span>{t.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
