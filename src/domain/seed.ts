import { FLOW } from './orders.ts'
import { subtotalOf } from './pricing.ts'
import { BRAND } from '../brand.ts'
import type { Catalog, Category, Courier, Order, OrderLine, Presentation, Product, Settings, StockItem, Zone } from './types.ts'

/**
 * DATOS DE EJEMPLO para mostrar la plantilla.
 * Los productos, precios, zonas y domiciliarios reales los carga el negocio desde el panel.
 */

const cat = (id: string, name: string, position: number): Category => ({ id, name, slug: id, position })

export const SEED_CATEGORIES: Category[] = [
  cat('pescados', 'Pescados', 1),
  cat('mariscos', 'Mariscos', 2),
  cat('sushi-en-casa', 'Sushi en casa', 3),
  cat('despensa', 'Salsas y despensa', 4),
]

const pres = (id: string, label: string, price: number, cost: number): Presentation => ({ id, label, price, cost })

const prod = (
  id: string, name: string, categoryId: string, description: string,
  presentations: Presentation[], featured = false,
): Product => ({
  id, name, slug: id, categoryId, description, images: [], presentations, active: true, featured,
  createdAt: '2026-12-01T12:00:00.000Z',
})

export const SEED_PRODUCTS: Product[] = [
  prod('salmon-filete', 'Salmón en filete', 'pescados',
    'Salmón chileno sin espinas ni piel, porcionado y empacado al vacío. Ideal a la plancha, al horno o para sushi.',
    [pres('500g', '500 g', 46000, 31000), pres('1kg', '1 kg', 88000, 60000)], true),
  prod('atun-lomo', 'Lomo de atún aleta amarilla', 'pescados',
    'Lomo de atún grado sashimi, color rojo intenso y textura firme. Perfecto sellado o en tartar.',
    [pres('500g', '500 g', 42000, 28000), pres('1kg', '1 kg', 80000, 54000)], true),
  prod('tilapia-filete', 'Filete de tilapia roja', 'pescados',
    'Filetes delgados y suaves que se cocinan en minutos. El favorito para el almuerzo de la semana.',
    [pres('1kg', '1 kg', 32000, 21000)]),
  prod('salmon-ahumado', 'Salmón ahumado en láminas', 'pescados',
    'Ahumado en frío y cortado en láminas finas. Listo para tostadas, ensaladas o bagels.',
    [pres('200g', '200 g', 29000, 18500)], true),
  prod('camaron-jumbo', 'Camarón jumbo pelado', 'mariscos',
    'Camarón grande, pelado y desvenado, congelado individualmente para que uses solo lo que necesitas.',
    [pres('500g', '500 g', 39000, 26000), pres('1kg', '1 kg', 74000, 50000)], true),
  prod('langostinos', 'Langostinos enteros', 'mariscos',
    'Langostinos con cabeza, perfectos para la parrilla o un arroz marinero.',
    [pres('1kg', '1 kg', 68000, 46000)]),
  prod('pulpo', 'Pulpo cocido', 'mariscos',
    'Tentáculos de pulpo ya cocidos y tiernos. Solo hay que dorarlos y servir.',
    [pres('500g', '500 g', 58000, 39000)]),
  prod('calamar-anillos', 'Calamar en anillos', 'mariscos',
    'Anillos limpios listos para apanar o saltear con ajo.',
    [pres('500g', '500 g', 24000, 15500)]),
  prod('kit-sushi', 'Kit sushi para 4', 'sushi-en-casa',
    'Todo para hacer sushi en casa: salmón, arroz, alga nori, queso crema, salsa de soya, jengibre y esterilla.',
    [pres('kit', 'Kit completo', 115000, 72000)], true),
  prod('arroz-sushi', 'Arroz para sushi', 'sushi-en-casa',
    'Arroz japonés de grano corto que queda en su punto pegajoso.',
    [pres('1kg', '1 kg', 18000, 11000)]),
  prod('nori', 'Alga nori', 'sushi-en-casa',
    'Hojas tostadas para enrollar. Paquete de 10 hojas.',
    [pres('10', '10 hojas', 14000, 8000)]),
  prod('soya', 'Salsa de soya', 'despensa',
    'Salsa de soya japonesa de fermentación natural.',
    [pres('250ml', '250 ml', 12000, 7000)]),
  prod('ponzu', 'Salsa ponzu', 'despensa',
    'Cítrica y ligera, ideal para pescados crudos y a la plancha.',
    [pres('250ml', '250 ml', 19000, 11500)]),
]

export const SEED_ZONES: Zone[] = [
  { id: 'poblado', name: 'El Poblado', fee: 8000 },
  { id: 'laureles', name: 'Laureles y Estadio', fee: 8000 },
  { id: 'envigado', name: 'Envigado', fee: 10000 },
  { id: 'sabaneta', name: 'Sabaneta', fee: 12000 },
  { id: 'belen', name: 'Belén', fee: 9000 },
  { id: 'centro', name: 'Centro y alrededores', fee: 9000 },
]

export const SEED_COURIERS: Courier[] = [
  { id: 'c1', name: 'Andrés', phone: '573000000001', token: 'demoandres00000000000000000000000000000000' },
  { id: 'c2', name: 'Camila', phone: '573000000002', token: 'democamila00000000000000000000000000000000' },
]

/** Ajustes con los que arranca una tienda nueva. */
export function defaultSettings(): Settings {
  return {
    open: true,
    notice: '',
    hours: 'Lunes a sábado de 9 de la mañana a 6 de la tarde',
    minOrder: 0,
    whatsapp: BRAND.whatsapp,
    demoPayments: true,
    storeName: BRAND.name,
    tagline: BRAND.tagline,
    heroTitle: BRAND.heroTitle,
    heroText: BRAND.heroText,
    heroProductId: null,
    closedMessage: '',
    city: BRAND.city,
    address: '',
    email: '',
    instagram: '',
    facebook: '',
    tiktok: '',
    freeDeliveryFrom: 0,
    lowStockDefault: 3,
    sellWithoutStock: false,
    policies: '',
    billingEnabled: false,
    codEnabled: true,
  }
}

/** Existencias de ejemplo. Lo que no está aquí arranca sin controlar. */
export const SEED_STOCK: StockItem[] = [
  ['salmon-filete', '500g', 14, 4], ['salmon-filete', '1kg', 9, 3],
  ['atun-lomo', '500g', 6, 3], ['atun-lomo', '1kg', 2, 3],
  ['tilapia-filete', '1kg', 18, 5],
  ['salmon-ahumado', '200g', 11, 4],
  ['camaron-jumbo', '500g', 12, 4], ['camaron-jumbo', '1kg', 5, 2],
  ['langostinos', '1kg', 4, 2],
  ['pulpo', '500g', 0, 2],
  ['calamar-anillos', '500g', 10, 3],
  ['kit-sushi', 'kit', 3, 2],
  ['arroz-sushi', '1kg', 20, 5],
  ['nori', '10', 25, 6],
].map(([productId, presentationId, stock, minStock]) => ({
  productId: productId as string, presentationId: presentationId as string, tracked: true, stock: stock as number, minStock: minStock as number,
}))

export function seedCatalog(): Catalog {
  return {
    categories: structuredClone(SEED_CATEGORIES),
    products: structuredClone(SEED_PRODUCTS),
    zones: structuredClone(SEED_ZONES),
    couriers: structuredClone(SEED_COURIERS),
    settings: {
      ...defaultSettings(),
      notice: 'Domicilio en frío el mismo día para pedidos antes de las 2 de la tarde',
      minOrder: 30000,
      freeDeliveryFrom: 200000,
      policies: 'Entregamos el mismo día los pedidos pagados antes de las 2 de la tarde. Todos los productos viajan congelados o refrigerados. Si algo llega en mal estado, escríbenos por WhatsApp el mismo día con una foto y te lo cambiamos o te devolvemos el dinero.',
    },
    inventory: structuredClone(SEED_STOCK),
    soldOut: [],
  }
}

/** Generador pseudoaleatorio con semilla, para que los pedidos de ejemplo sean siempre los mismos. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

const NAMES = ['Laura Gómez', 'Santiago Restrepo', 'Mariana Ochoa', 'Juan Pablo Arango', 'Valentina Ríos', 'Felipe Mejía',
  'Daniela Zapata', 'Carlos Henao', 'Sara Montoya', 'Andrés Vélez', 'Isabela Cano', 'Tomás Quintero']

/** Pedidos de los últimos días para que el panel y los reportes no se vean vacíos en la demostración. */
export function seedOrders(now = new Date(), startNum = 1001): Order[] {
  const r = rng(7)
  const orders: Order[] = []
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  let num = startNum
  for (let back = 13; back >= 0; back--) {
    const perDay = back === 0 ? 4 : 1 + Math.floor(r() * 3)
    for (let k = 0; k < perDay; k++) {
      const created = new Date(now)
      created.setDate(created.getDate() - back)
      created.setHours(back === 0 ? Math.max(9, now.getHours() - 3 + k) : 9 + Math.floor(r() * 8), Math.floor(r() * 60), 0, 0)
      if (created > now) created.setTime(now.getTime() - (4 - k) * 11 * 60000)

      const lines: OrderLine[] = []
      const n = 1 + Math.floor(r() * 3)
      for (let i = 0; i < n; i++) {
        const p = pick(SEED_PRODUCTS)
        const pr = pick(p.presentations)
        if (lines.some(l => l.productId === p.id && l.presentationId === pr.id)) continue
        lines.push({ productId: p.id, presentationId: pr.id, name: p.name, presentation: pr.label,
          qty: 1 + Math.floor(r() * 2), unit: pr.price, unitCost: pr.cost })
      }
      const zone = pick(SEED_ZONES)
      const subtotal = subtotalOf(lines)
      // Los de hoy van en distintos pasos. Los anteriores ya se entregaron, con algún cancelado.
      const status = back === 0 ? FLOW[Math.min(k, 3)] : r() < 0.06 ? 'cancelado' : 'entregado'
      const steps = status === 'cancelado' ? ['recibido', 'cancelado'] as const : FLOW.slice(0, FLOW.indexOf(status) + 1)
      const name = pick(NAMES)
      orders.push({
        id: `seed-${num}`,
        num,
        code: `DEMO${num}`,
        createdAt: created.toISOString(),
        customer: { name, phone: `300${Math.floor(1000000 + r() * 8999999)}`, email: '' },
        zoneId: zone.id,
        zoneName: zone.name,
        address: `Calle ${10 + Math.floor(r() * 40)} # ${20 + Math.floor(r() * 50)} - ${10 + Math.floor(r() * 80)}`,
        notes: r() < 0.3 ? 'Dejar en portería' : '',
        lines,
        subtotal,
        delivery: zone.fee,
        total: subtotal + zone.fee,
        // De hoy, el que está en preparación es contra entrega y todavía no se ha cobrado.
        payment: back === 0 && k === 1
          ? { method: 'contraentrega', status: 'pendiente', reference: `DEMO${num}`, cashMethod: null }
          : { method: 'wompi', status: 'aprobado', reference: `DEMO${num}`, paidAt: created.toISOString(), cashMethod: null },
        status,
        courierId: null,
        history: steps.map((s, i) => ({ status: s, at: new Date(created.getTime() + i * 25 * 60000).toISOString() })),
        billing: null,
        invoice: { status: 'no_aplica', number: null, at: null },
        stockApplied: false,
        deliveryToken: `demo${num}`.padEnd(40, '0'),
        ownerUnread: back === 0 && k === 0 ? 1 : 0,
        customerUnread: 0,
        messages: back === 0 && k === 0
          ? [{ id: `m${num}`, sender: 'cliente', body: 'Hola, ¿me pueden confirmar si el pedido llega antes de las 2?', at: new Date(created.getTime() + 5 * 60000).toISOString() }]
          : [],
      })
      num++
    }
  }
  return orders
}
