import { useId } from 'react'
import { useFavorites } from '../data/favorites.tsx'
import { useToast } from './toast.tsx'

const HEART = 'M12 20.6s-7.6-4.7-9.6-9.4C.9 7.7 3.1 4.3 6.6 4.3c2 0 3.5 1.1 4.4 2.6.9-1.5 2.4-2.6 4.4-2.6 3.5 0 5.7 3.4 4.2 6.9-2 4.7-9.6 9.4-9.6 9.4Z'

/** Corazón de favoritos que se llena como un vaso al tocarlo. */
export function HeartButton({ productId, name, className = '' }: { productId: string; name: string; className?: string }) {
  const fav = useFavorites()
  const toast = useToast()
  const on = fav.has(productId)
  const clip = `heart-${useId().replace(/:/g, '')}`
  return (
    <button type="button" className={`heart-btn ${on ? 'on' : ''} ${className}`} aria-pressed={on}
      aria-label={on ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`}
      onClick={e => { e.preventDefault(); e.stopPropagation(); fav.toggle(productId); if (!on) toast(`${name} quedó en tus favoritos`) }}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <defs><clipPath id={clip}><path d={HEART} /></clipPath></defs>
        <g clipPath={`url(#${clip})`}>
          <path className="heart-liquid" d="M-6 3.2c3-1.6 5-1.6 8 0s5 1.6 8 0 5-1.6 8 0 5 1.6 8 0V26H-6Z" />
        </g>
        <path d={HEART} className="heart-line" fill="none" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
    </button>
  )
}
