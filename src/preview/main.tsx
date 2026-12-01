import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import '../index.css'
import '../shop/shop.css'
import '../admin/admin.css'
import './preview.css'
import { AdminApp } from '../admin/AdminApp.tsx'
import { CartProvider } from '../data/cart.tsx'
import { StoreProvider, useSnapshot } from '../data/hooks.tsx'
import { isPaid } from '../domain/orders.ts'
import { ShopApp } from '../shop/ShopApp.tsx'
import { ToastProvider } from '../ui/toast.tsx'
import { setPreviewHandler, type PreviewView } from './nav.ts'

const KEY = 'tienda:vista'

function Bar({ view, setView }: { view: PreviewView; setView: (v: PreviewView) => void }) {
  const snap = useSnapshot()
  const fresh = snap.orders.filter(o => isPaid(o) && o.status === 'recibido').length
  return (
    <div className="pv-bar">
      <span className="pv-label">Vista previa</span>
      <div className="pv-seg" role="tablist" aria-label="Qué ver">
        <button role="tab" aria-selected={view === 'tienda'} className={view === 'tienda' ? 'on' : ''} onClick={() => setView('tienda')}>Tienda del cliente</button>
        <button role="tab" aria-selected={view === 'panel'} className={view === 'panel' ? 'on' : ''} onClick={() => setView('panel')}>
          Panel de la dueña {fresh > 0 && <span className="pv-count">{fresh}</span>}
        </button>
      </div>
    </div>
  )
}

function Preview() {
  const [view, setViewState] = useState<PreviewView>(() => {
    try { return localStorage.getItem(KEY) === 'panel' ? 'panel' : 'tienda' } catch { return 'tienda' }
  })
  const setView = (v: PreviewView) => {
    setViewState(v)
    try { localStorage.setItem(KEY, v) } catch { /* sin almacenamiento */ }
    window.scrollTo(0, 0)
  }
  useEffect(() => { setPreviewHandler(setView); return () => setPreviewHandler(null) }, [])

  return (
    <>
      <Bar view={view} setView={setView} />
      <div hidden={view !== 'tienda'}>
        <MemoryRouter>
          <CartProvider><ShopApp /></CartProvider>
        </MemoryRouter>
      </div>
      <div hidden={view !== 'panel'}>
        <MemoryRouter initialEntries={['/pedidos']}>
          <AdminApp />
        </MemoryRouter>
      </div>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <ToastProvider>
        <Preview />
      </ToastProvider>
    </StoreProvider>
  </StrictMode>,
)
