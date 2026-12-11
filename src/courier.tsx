import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './courier/courier.css'
import { CourierApp } from './courier/CourierApp.tsx'
import { StoreProvider } from './data/hooks.tsx'
import { ToastProvider } from './ui/toast.tsx'

/** Página de entregas del domiciliario: /domiciliario/<su enlace privado>. */
const token = decodeURIComponent(location.pathname.replace(/^\/domiciliario\/?/, '').split('/')[0] ?? '').trim()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <ToastProvider>
        <CourierApp token={token} />
      </ToastProvider>
    </StoreProvider>
  </StrictMode>,
)
