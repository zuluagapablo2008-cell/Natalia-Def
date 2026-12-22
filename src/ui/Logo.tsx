import { useCatalog } from '../data/hooks.tsx'

/**
 * Símbolo de G&O Market: una ola con el sol del mediodía, en los colores de la tienda.
 * Es provisional hasta que exista el manual de marca.
 */
export function LogoMark({ size = 34, light }: { size?: number; light?: boolean }) {
  const bg = light ? '#FBF8F4' : 'var(--brand)'
  const wave = light ? 'var(--brand)' : '#FBF8F4'
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className="logo-mark">
      <rect width="64" height="64" rx="18" fill={bg} />
      <circle cx="42" cy="22" r="8" fill="var(--accent)" />
      <path d="M10 38c5-5 9-5 14 0s9 5 14 0 9-5 14 0" fill="none" stroke={wave} strokeWidth="5" strokeLinecap="round" />
      <path d="M10 49c5-5 9-5 14 0s9 5 14 0 9-5 14 0" fill="none" stroke={wave} strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Logo con el nombre que la dueña pone en Ajustes. La última palabra va en letra cursiva,
 * como "G&O Market", para que se sienta cercano sin perder lo serio.
 */
export function Logo({ light }: { light?: boolean }) {
  const { settings } = useCatalog()
  const words = settings.storeName.trim().split(/\s+/)
  const last = words.length > 1 ? words.pop() : ''
  return (
    <span className={`logo ${light ? 'logo-light' : ''}`}>
      <LogoMark light={light} />
      <span className="logo-word">
        {words.join(' ')}{last && <> <em>{last}</em></>}
      </span>
    </span>
  )
}
