import './ui/noZoom.ts'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './admin/admin.css'
import { AdminApp } from './admin/AdminApp.tsx'
import { StoreProvider } from './data/hooks.tsx'
import { ToastProvider } from './ui/toast.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename="/admin">
      <StoreProvider>
        <ToastProvider>
          <AdminApp />
        </ToastProvider>
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>,
)
