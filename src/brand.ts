/**
 * MARCA.
 *
 * Valores de arranque. El nombre, los textos de la portada y los datos de contacto
 * los cambia la dueña desde Ajustes en el panel. Los colores viven en src/index.css
 * y el logo en src/ui/Logo.tsx, y se cambian con el manual de marca.
 */
export const BRAND = {
  name: 'G&O Market',
  tagline: 'Del mar a tu cocina',
  /** Frase grande de la portada. */
  heroTitle: 'Salmón y mariscos frescos, en tu puerta hoy',
  heroText: 'Cortes listos para cocinar en casa, empacados al vacío y entregados en frío.',
  city: 'Medellín',
  /** WhatsApp de la tienda en formato internacional, solo números. */
  whatsapp: '573000000000',
  whatsappDisplay: '300 000 0000',
  email: '',
  instagram: 'https://www.instagram.com/',
} as const

/** 573001234567 se muestra como 300 123 4567. */
export function phoneDisplay(phone: string) {
  const d = phone.replace(/\D/g, '').replace(/^57(?=\d{10}$)/, '')
  return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d
}

export const whatsappLink = (text?: string, phone: string = BRAND.whatsapp) =>
  `https://wa.me/${phone.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`
