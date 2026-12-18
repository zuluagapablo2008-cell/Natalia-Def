import { SEED_PRODUCTS } from './seed.ts'
import type { Category } from './types.ts'

/**
 * CATÁLOGO REAL de G&O Market, tal como lo mandó la tienda.
 * Los precios llegan después: mientras tanto van en 0 y la tienda muestra "Precio por confirmar".
 * `scripts/catalogo-real.ts` convierte esto en supabase/catalogo-real.sql.
 * Las recetas de src/domain/recipes.ts enlazan estos productos por su id.
 */

const cat = (id: string, name: string, position: number): Category => ({ id, name, slug: id, position })

/** Las categorías sin productos no salen en la tienda hasta que la dueña les agregue uno. */
export const REAL_CATEGORIES: Category[] = [
  cat('mariscos', 'Mariscos', 1),
  cat('pescados', 'Pescados', 2),
  cat('apanados', 'Apanados', 3),
  cat('gyozas', 'Gyozas', 4),
  cat('pollo', 'Pollo', 5),
  cat('cerdo', 'Cerdo', 6),
  cat('sushi-en-casa', 'Sushi en casa', 7),
  cat('acompanantes', 'Acompañantes', 8),
  cat('despensa', 'Secos y salsas', 9),
]

export interface RealProduct {
  id: string
  name: string
  categoryId: string
  description: string
  presentations: { id: string; label: string }[]
  featured?: boolean
}

const KILO = [{ id: '1kg', label: '1 kilo' }]
const LIBRA = [{ id: '1lb', label: '1 libra' }]

export const REAL_PRODUCTS: RealProduct[] = [
  // Mariscos
  { id: 'camaron-mediano', name: 'Camarón mediano crudo', categoryId: 'mariscos', presentations: KILO,
    description: 'Camarón mediano crudo y congelado. Rinde muy bien en arroces, ceviches, pastas y cazuelas.' },
  { id: 'camaron-grande', name: 'Camarón grande crudo', categoryId: 'mariscos', presentations: KILO, featured: true,
    description: 'Camarón grande crudo y congelado, de buen tamaño para lucirlo al ajillo, a la plancha o en pasta.' },
  { id: 'langostino-16-20', name: 'Langostino 16/20 crudo', categoryId: 'mariscos', presentations: KILO, featured: true,
    description: 'Langostino crudo de calibre 16 a 20 piezas por libra. Grande y jugoso, ideal a la plancha o a la parrilla.' },
  { id: 'calamar-anillos-crudos', name: 'Anillos de calamar', categoryId: 'mariscos', presentations: LIBRA,
    description: 'Anillos de calamar limpios y crudos, listos para apanar, saltear o agregar a una cazuela.' },
  { id: 'palmito-surimi', name: 'Palmito de surimi', categoryId: 'mariscos', presentations: LIBRA,
    description: 'Palitos de surimi con sabor a cangrejo. Ya vienen cocidos: perfectos para ensaladas, sushi y entradas frías.' },

  // Pescados
  { id: 'salmon-porcionado', name: 'Salmón porcionado', categoryId: 'pescados', presentations: KILO, featured: true,
    description: 'Salmón en porciones individuales, listas para el horno, la sartén o la parrilla.' },
  { id: 'salmon-cubos', name: 'Cubos de salmón', categoryId: 'pescados', presentations: KILO, featured: true,
    description: 'Salmón cortado en cubos parejos. Práctico para bowls, brochetas, salteados y pastas.' },
  { id: 'atun-cubos', name: 'Cubos de lomo de atún', categoryId: 'pescados', presentations: KILO,
    description: 'Lomo de atún en cubos, listo para bowls, salteados o sellar a la sartén en segundos.' },
  { id: 'atun-steak', name: 'Atún steak', categoryId: 'pescados', presentations: LIBRA,
    description: 'Corte grueso de lomo de atún para sellar por fuera y servir en lonchas, o a la plancha.' },
  { id: 'tilapia-filete-5-7', name: 'Filete de tilapia 5/7', categoryId: 'pescados', presentations: KILO,
    description: 'Filetes de tilapia de 5 a 7 onzas, suaves y sin espinas. Se cocinan en minutos.' },
  { id: 'basa-filete', name: 'Filete de basa', categoryId: 'pescados', presentations: KILO,
    description: 'Filete blanco de sabor suave y textura tierna. Muy bueno en salsas, sudados y al horno.' },
  { id: 'trucha-mariposa', name: 'Trucha mariposa', categoryId: 'pescados', presentations: KILO,
    description: 'Trucha abierta en mariposa y sin espinas centrales, lista para el horno o la sartén.' },

  // Apanados
  { id: 'deditos-tilapia-apanados', name: 'Deditos de tilapia apanados finas hierbas', categoryId: 'apanados', presentations: LIBRA,
    description: 'Deditos de tilapia apanados con finas hierbas. Van directo del congelador a la freidora de aire, el horno o el aceite.' },
  { id: 'camarones-apanados', name: 'Camarones apanados finas hierbas', categoryId: 'apanados', presentations: [{ id: 'paquete', label: 'Paquete' }],
    description: 'Camarones apanados con finas hierbas, crocantes por fuera y jugosos por dentro. Se preparan sin descongelar.' },
  { id: 'calamar-anillos-apanados', name: 'Anillos de calamar apanados', categoryId: 'apanados', presentations: LIBRA,
    description: 'Anillos de calamar ya apanados para una picada en minutos. Se preparan sin descongelar.' },

  // Gyozas
  { id: 'gyozas-cerdo', name: 'Gyozas de cerdo', categoryId: 'gyozas', presentations: LIBRA,
    description: 'Empanaditas japonesas rellenas de cerdo. Doradas a la sartén y terminadas al vapor quedan perfectas.' },
  { id: 'gyozas-camaron', name: 'Gyozas de camarón', categoryId: 'gyozas', presentations: LIBRA,
    description: 'Empanaditas japonesas rellenas de camarón. Se cocinan directo del congelador en pocos minutos.' },

  // Papas y acompañantes
  { id: 'papas-francesas', name: 'Papas francesas precocidas', categoryId: 'acompanantes', presentations: [{ id: '2-5kg', label: '2,5 kilos' }],
    description: 'Papas a la francesa precocidas y congeladas. Quedan crocantes en freidora de aire, horno o aceite.' },
]

/** Productos de la plantilla que se borran al cargar el catálogo real. Ninguno comparte id con los reales. */
export const EXAMPLE_PRODUCT_IDS = SEED_PRODUCTS.map(p => p.id)
