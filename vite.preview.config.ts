import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Vista previa: tienda y panel en una sola página, con rutas relativas para publicarla donde sea.
export default defineConfig({
  base: './',
  build: { outDir: 'dist-preview', rolldownOptions: { input: { preview: 'preview.html' }, output: { inlineDynamicImports: true } } },
  plugins: [react()],
})
