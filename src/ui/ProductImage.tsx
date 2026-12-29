import { useState } from 'react'
import type { Product } from '../domain/types.ts'

/**
 * Foto del producto. Mientras el negocio sube sus fotos reales se muestra una ilustración
 * según la categoría, para que la plantilla no se vea con huecos.
 */
const TONES: Record<string, [string, string]> = {
  pescados: ['#FDE3D8', '#F7B9A2'],
  mariscos: ['#FCE8D5', '#F4C59B'],
  'sushi-en-casa': ['#DDEDEA', '#A9D2CB'],
  despensa: ['#EDE7DD', '#D5C7AE'],
  apanados: ['#FBEBCB', '#F2CF8C'],
  gyozas: ['#E6EFE2', '#BFD8B5'],
  acompanantes: ['#FBEFC9', '#F0D88A'],
  pollo: ['#FBE6CF', '#EFC199'],
  cerdo: ['#F8E0DC', '#E9B7AE'],
}

/** Ilustración que usa cada categoría nueva mientras no tenga fotos. */
const ART: Record<string, string> = { apanados: 'pescados', gyozas: 'sushi-en-casa', acompanantes: 'despensa', pollo: 'despensa', cerdo: 'despensa' }

function Art({ kind }: { kind: string }) {
  const ink = '#0E3B43'
  const accent = '#F07B5A'
  switch (kind) {
    case 'mariscos':
      return (
        <g fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M70 120c0-30 22-52 52-52 22 0 38 14 38 32 0 14-10 24-24 24-10 0-18-7-18-16" fill={accent} fillOpacity=".25" />
          <path d="M94 110c6 2 12 8 14 16 M104 92c6 3 11 9 12 17 M120 80c5 4 8 10 8 17" />
          <path d="M70 120l-16 10 M70 120l-6 18 M70 120l4 18" />
          <path d="M150 82c10-10 22-14 34-12 M156 92c12-6 24-6 34-2" />
          <circle cx="146" cy="96" r="3" fill={ink} />
        </g>
      )
    case 'sushi-en-casa':
      return (
        <g strokeWidth="5" stroke={ink} strokeLinejoin="round">
          <ellipse cx="80" cy="128" rx="30" ry="12" fill={ink} />
          <rect x="50" y="98" width="60" height="30" fill={ink} />
          <ellipse cx="80" cy="98" rx="30" ry="12" fill="#FBF8F4" />
          <ellipse cx="80" cy="98" rx="14" ry="6" fill={accent} stroke="none" />
          <ellipse cx="148" cy="116" rx="30" ry="12" fill={ink} />
          <rect x="118" y="86" width="60" height="30" fill={ink} />
          <ellipse cx="148" cy="86" rx="30" ry="12" fill="#FBF8F4" />
          <ellipse cx="148" cy="86" rx="14" ry="6" fill={accent} stroke="none" />
          <path d="M40 60l140 30 M44 48l140 30" strokeLinecap="round" fill="none" />
        </g>
      )
    case 'despensa':
      return (
        <g stroke={ink} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M98 52h24v18l14 18v62a8 8 0 0 1-8 8h-36a8 8 0 0 1-8-8V88l14-18Z" fill="#FBF8F4" />
          <path d="M84 100h52v34H84Z" fill={accent} fillOpacity=".85" />
          <path d="M96 44h28" />
          <path d="M150 150c0-20 10-36 22-36s22 16 22 36Z" fill={ink} fillOpacity=".12" />
        </g>
      )
    default:
      return (
        <g stroke={ink} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M40 110c22-34 60-46 98-34 14 4 26 14 34 34-8 20-20 30-34 34-38 12-76 0-98-34Z" fill={accent} fillOpacity=".9" />
          <path d="M172 110l26-24v48Z" fill={accent} fillOpacity=".9" />
          <path d="M92 86c8 8 10 40 0 48 M116 82c8 10 10 46 0 56" fill="none" stroke="#FBF8F4" strokeOpacity=".8" />
          <circle cx="64" cy="104" r="4" fill={ink} stroke="none" />
        </g>
      )
  }
}

/**
 * Fotos provisionales de la tienda, en public/fotos, para los productos que todavía no tienen
 * foto subida desde el panel. En cuanto la dueña sube una, se usa la suya.
 */
const STOCK_PHOTOS = new Set(['atun-cubos', 'atun-steak', 'basa-filete', 'camaron-grande', 'camaron-mediano', 'deditos-tilapia-apanados', 'langostino-16-20', 'palmito-surimi', 'salmon-cubos', 'salmon-porcionado', 'tilapia-filete-5-7', 'trucha-mariposa', 'calamar-anillos-crudos', 'camarones-apanados', 'calamar-anillos-apanados', 'gyozas-cerdo', 'gyozas-camaron', 'papas-francesas'])

type ImageProduct = Pick<Product, 'images' | 'categoryId' | 'name'> & { id?: string }

/** Primera foto del producto: la subida por la dueña o, si no hay, la provisional. */
export function photoOf(product: ImageProduct, index = 0): string | undefined {
  if (product.images[index]) return product.images[index]
  if (index === 0 && product.id && STOCK_PHOTOS.has(product.id)) return `/fotos/${product.id}.webp`
  return undefined
}

/** Foto real: mientras llega muestra un brillo que pasa, nunca un hueco en blanco. */
function Photo({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <span className={`pimg-wrap ${loaded ? 'is-loaded' : 'shimmer'} ${className}`}>
      <img className="pimg" src={src} alt={alt} loading="lazy" onLoad={() => setLoaded(true)} onError={() => setLoaded(true)} />
    </span>
  )
}

export function ProductImage({ product, index = 0, className = '' }: { product: ImageProduct; index?: number; className?: string }) {
  const src = photoOf(product, index)
  if (src) return <Photo key={src} src={src} alt={product.name} className={className} />
  const [a, b] = TONES[product.categoryId] ?? ['#E7EEF0', '#C2D6DA']
  return (
    <div className={`pimg pimg-art ${className}`} style={{ background: `radial-gradient(120% 90% at 30% 20%, ${a}, ${b})` }} role="img" aria-label={product.name}>
      <svg viewBox="0 0 240 200" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <Art kind={ART[product.categoryId] ?? product.categoryId} />
      </svg>
    </div>
  )
}
