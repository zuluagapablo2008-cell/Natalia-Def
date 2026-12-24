import { amountLabel, MAX_QTY } from '../domain/pricing.ts'
import { Icon } from '../ui/Icon.tsx'

/** Cantidad de una presentación en el carrito: "− 2 kilos +". En 1, el botón de quitar la saca del carrito. */
export function AmountPicker({ label, qty, onChange, small }: { label: string; qty: number; onChange: (qty: number) => void; small?: boolean }) {
  return (
    <div className={`amt ${small ? 'amt-sm' : ''}`}>
      <button type="button" aria-label={qty <= 1 ? 'Quitar del carrito' : 'Quitar uno'} onClick={() => onChange(qty - 1)}>
        <Icon name={qty <= 1 ? 'trash' : 'minus'} size={small ? 16 : 18} />
      </button>
      <strong aria-live="polite">{amountLabel(label, qty)}</strong>
      <button type="button" aria-label="Agregar uno más" onClick={() => onChange(qty + 1)} disabled={qty >= MAX_QTY}>
        <Icon name="plus" size={small ? 16 : 18} />
      </button>
    </div>
  )
}
