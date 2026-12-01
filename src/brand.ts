/**
 * MARCA PROVISIONAL.
 *
 * Todo lo que identifica a la tienda vive aquí y en las variables de color de src/index.css.
 * Cuando el cliente apruebe el manual de marca, se cambia este archivo y esos colores,
 * y el resto de la tienda y del panel se actualiza solo.
 */
export const BRAND = {
  name: 'Marea',
  tagline: 'Del mar a tu cocina',
  /** Frase grande de la portada. */
  heroTitle: 'Salmón y mariscos frescos, en tu puerta hoy',
  heroText: 'Cortes listos para cocinar en casa, empacados al vacío y entregados en frío.',
  city: 'Medellín',
  /** WhatsApp de la tienda en formato internacional, solo números. */
  whatsapp: '573000000000',
  whatsappDisplay: '300 000 0000',
  email: 'hola@marea.co',
  instagram: 'https://www.instagram.com/',
} as const

export const whatsappLink = (text?: string, phone: string = BRAND.whatsapp) =>
  `https://wa.me/${phone.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`
