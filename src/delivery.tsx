import './ui/noZoom.ts'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './delivery/delivery.css'
import { DeliveryApp } from './delivery/DeliveryApp.tsx'
import { StoreProvider } from './data/hooks.tsx'
import { ToastProvider } from './ui/toast.tsx'

/** Página del domiciliario para un pedido: /entrega/<enlace del pedido>. */
const token = decodeURIComponent(location.pathname.replace(/^\/entrega\/?/, '').split('/')[0] ?? '').trim()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <ToastProvider>
        <DeliveryApp token={token} />
      </ToastProvider>
    </StoreProvider>
  </StrictMode>,
)
