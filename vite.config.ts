import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Tres páginas, un solo proyecto: index.html es la tienda, admin.html el panel en /admin
// y entrega.html la página del domiciliario en /entrega/<enlace del pedido>.
export default defineConfig({
  build: {
    rolldownOptions: { input: { index: 'index.html', admin: 'admin.html', entrega: 'entrega.html' } },
  },
  plugins: [
    react(),
    {
      // En desarrollo, /admin y sus subrutas sirven admin.html, igual que vercel.json en producción.
      name: 'admin-route',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url && /^\/admin(\/|\?|$)/.test(req.url)) req.url = '/admin.html'
          else if (req.url && /^\/entrega(\/|\?|$)/.test(req.url)) req.url = '/entrega.html'
          next()
        })
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url && /^\/admin(\/|\?|$)/.test(req.url)) req.url = '/admin.html'
          else if (req.url && /^\/entrega(\/|\?|$)/.test(req.url)) req.url = '/entrega.html'
          next()
        })
      },
    },
  ],
})
