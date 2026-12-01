import { BRAND } from '../brand.ts'

/** Logo provisional: se reemplaza por el del manual de marca. */
export function Logo({ light }: { light?: boolean }) {
  return (
    <span className={`logo ${light ? 'logo-light' : ''}`}>
      <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill={light ? '#FBF8F4' : 'var(--brand)'} />
        <path d="M12 38c6-8 14-8 20 0s14 8 20 0" fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap="round" />
        <path d="M12 26c6-8 14-8 20 0s14 8 20 0" fill="none" stroke={light ? 'var(--brand)' : '#FBF8F4'} strokeWidth="6" strokeLinecap="round" />
      </svg>
      <span className="logo-word">{BRAND.name}</span>
    </span>
  )
}
