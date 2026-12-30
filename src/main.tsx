import './ui/noZoom.ts'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './shop/shop.css'
import { CartProvider } from './data/cart.tsx'
import { StoreProvider } from './data/hooks.tsx'
import { ShopApp } from './shop/ShopApp.tsx'
import { ToastProvider } from './ui/toast.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <StoreProvider>
        <CartProvider>
          <ToastProvider>
            <ShopApp />
          </ToastProvider>
        </CartProvider>
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>,
)
