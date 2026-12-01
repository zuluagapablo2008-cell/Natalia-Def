/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Llave pública de Wompi. Sin ella la tienda usa la pasarela de prueba. */
  readonly VITE_WOMPI_PUBLIC_KEY?: string
  /** URL del proyecto de Supabase. Sin ella la tienda funciona en modo demostración. */
  readonly VITE_SUPABASE_URL?: string
  /** Llave publicable de Supabase, o la anon key en proyectos viejos. Es segura en el navegador. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
