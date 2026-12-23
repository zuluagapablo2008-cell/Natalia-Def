import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon.tsx'

export function Stepper({ value, onChange, min = 1, max = 50, small }: { value: number; onChange: (v: number) => void; min?: number; max?: number; small?: boolean }) {
  return (
    <div className={`stepper ${small ? 'stepper-sm' : ''}`}>
      <button type="button" aria-label="Quitar uno" onClick={() => onChange(Math.max(min - 1, value - 1))} disabled={value <= min - 1}>
        <Icon name={value <= 1 && min === 0 ? 'trash' : 'minus'} size={small ? 15 : 17} />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="Agregar uno" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}>
        <Icon name="plus" size={small ? 15 : 17} />
      </button>
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`toggle ${checked ? 'on' : ''}`}
      onClick={e => { e.stopPropagation(); onChange(!checked) }}>
      <span />
    </button>
  )
}

export function Field({ label, hint, error, ok, children }: { label: string; hint?: string; error?: string; ok?: boolean; children: ReactNode }) {
  const good = ok && !error
  return (
    <label className={`field ${error ? 'field-error' : ''} ${good ? 'field-ok' : ''}`}>
      <span className="field-label">{label}</span>
      {ok === undefined ? children : (
        <span className="field-ctl">
          {children}
          <span className="field-tick" aria-hidden="true"><Icon name="check" size={14} /></span>
        </span>
      )}
      {error ? <span className="field-msg">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}

/** Ventana encima de todo. En celular sube desde abajo. */
export function Sheet({ open, onClose, title, children, footer, wide, side, className = '' }: {
  open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean; side?: boolean; className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    ref.current?.focus()
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key) }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className={`sheet-backdrop ${side ? 'is-side' : ''}`} onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className={`sheet ${wide ? 'sheet-wide' : ''} ${side ? 'sheet-side' : ''} ${className}`} role="dialog" aria-modal="true" tabIndex={-1} ref={ref}>
        <header className="sheet-head">
          <div className="sheet-title">{title}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon: Parameters<typeof Icon>[0]['name']; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={26} /></div>
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}

export function Spinner() {
  return <span className="spinner" aria-label="Cargando" />
}
