import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Dos páginas, un solo proyecto: index.html es la tienda y admin.html es el panel en /admin.
export default defineConfig({
  build: {
    rolldownOptions: { input: { index: 'index.html', admin: 'admin.html' } },
  },
  plugins: [
    react(),
    {
      // En desarrollo, /admin y sus subrutas sirven admin.html, igual que vercel.json en producción.
      name: 'admin-route',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url && /^\/admin(\/|\?|$)/.test(req.url)) req.url = '/admin.html'
          next()
        })
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url && /^\/admin(\/|\?|$)/.test(req.url)) req.url = '/admin.html'
          next()
        })
      },
    },
  ],
})
