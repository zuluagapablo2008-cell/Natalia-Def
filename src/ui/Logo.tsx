import { useCatalog } from '../data/hooks.tsx'

/**
 * Logo de la tienda: un monograma con el nombre que la dueña pone en Ajustes.
 * Cuando esté el manual de marca, se reemplaza el símbolo por el logo oficial.
 */
export function Logo({ light }: { light?: boolean }) {
  const { settings } = useCatalog()
  return (
    <span className={`logo ${light ? 'logo-light' : ''}`}>
      <svg viewBox="0 0 64 64" width="32" height="32" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill={light ? '#FBF8F4' : 'var(--brand)'} />
        <text x="32" y="40" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontWeight="700" fontSize="21"
          fill={light ? 'var(--brand)' : '#FBF8F4'} letterSpacing="-1">
          G<tspan fill="var(--accent)">&amp;</tspan>O
        </text>
      </svg>
      <span className="logo-word">{settings.storeName}</span>
    </span>
  )
}
