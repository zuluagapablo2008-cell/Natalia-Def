import { useCatalog } from '../data/hooks.tsx'
import { money } from '../domain/util.ts'
import { Icon } from '../ui/Icon.tsx'

/** Barra que se llena a medida que el pedido se acerca al domicilio gratis. */
export function FreeDeliveryBar({ subtotal, dark }: { subtotal: number; dark?: boolean }) {
  const { settings } = useCatalog()
  const from = settings.freeDeliveryFrom
  if (!(from > 0)) return null
  const short = Math.max(0, from - subtotal)
  const pct = Math.min(100, (subtotal / from) * 100)
  return (
    <div className={`free-bar ${short === 0 ? 'on' : ''} ${dark ? 'dark' : ''}`}>
      <p>
        <Icon name="truck" size={17} />
        {short === 0
          ? <strong>¡Tu domicilio va gratis!</strong>
          : <span>Te faltan <strong className="num">{money(short)}</strong> para el domicilio gratis</span>}
      </p>
      <div className="free-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Avance al domicilio gratis">
        <span style={{ width: `${Math.max(pct, 6)}%` }} />
      </div>
    </div>
  )
}
