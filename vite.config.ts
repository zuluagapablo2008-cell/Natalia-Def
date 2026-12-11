import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Tres páginas, un solo proyecto: index.html es la tienda, admin.html el panel en /admin
// y domiciliario.html la página de entregas en /domiciliario.
export default defineConfig({
  build: {
    rolldownOptions: { input: { index: 'index.html', admin: 'admin.html', domiciliario: 'domiciliario.html' } },
  },
  plugins: [
    react(),
    {
      // En desarrollo, /admin y sus subrutas sirven admin.html, igual que vercel.json en producción.
      name: 'admin-route',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url && /^\/admin(\/|\?|$)/.test(req.url)) req.url = '/admin.html'
          else if (req.url && /^\/domiciliario(\/|\?|$)/.test(req.url)) req.url = '/domiciliario.html'
          next()
        })
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url && /^\/admin(\/|\?|$)/.test(req.url)) req.url = '/admin.html'
          else if (req.url && /^\/domiciliario(\/|\?|$)/.test(req.url)) req.url = '/domiciliario.html'
          next()
        })
      },
    },
  ],
})
