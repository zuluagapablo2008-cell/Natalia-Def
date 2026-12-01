/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Llave pública de Wompi. Sin ella la tienda usa la pasarela de prueba. */
  readonly VITE_WOMPI_PUBLIC_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
