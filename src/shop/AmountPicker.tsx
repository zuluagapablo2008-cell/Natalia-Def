import { amountLabel, MAX_QTY } from '../domain/pricing.ts'
import { Icon } from '../ui/Icon.tsx'

/**
 * Cantidad de una presentación: "− 2 kilos +".
 * Con min 0, en 1 el botón de quitar es una caneca y saca el producto del carrito.
 * Con min 1, sirve para escoger cuánto agregar antes de tocar el botón.
 */
export function AmountPicker({ label, qty, onChange, small, light, min = 0 }: {
  label: string; qty: number; onChange: (qty: number) => void; small?: boolean; light?: boolean; min?: number
}) {
  const trash = min === 0 && qty <= 1
  return (
    <div className={`amt ${small ? 'amt-sm' : ''} ${light ? 'amt-light' : ''}`}>
      <button type="button" aria-label={trash ? 'Quitar del carrito' : 'Quitar uno'} onClick={() => onChange(qty - 1)} disabled={qty <= min}>
        <Icon name={trash ? 'trash' : 'minus'} size={small ? 16 : 18} />
      </button>
      <strong aria-live="polite">{amountLabel(label, qty)}</strong>
      <button type="button" aria-label="Agregar uno más" onClick={() => onChange(qty + 1)} disabled={qty >= MAX_QTY}>
        <Icon name="plus" size={small ? 16 : 18} />
      </button>
    </div>
  )
}
