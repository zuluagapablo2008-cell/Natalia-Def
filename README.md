# Tienda online · plantilla

Tienda online para la marca nueva de productos del mar en presentaciones para el hogar.
Tiene dos partes en el mismo proyecto:

- **La tienda** en `/` para los clientes: catálogo por categorías, producto con presentaciones,
  carrito, pago y seguimiento del pedido.
- **El panel** en `/admin` para la dueña: pedidos en tiempo real, productos con fotos y precios,
  categorías, zonas de domicilio, domiciliarios, reportes en Excel y ajustes de la tienda.

## Estado

Es una **plantilla funcional en modo demostración**. Todo se puede usar de punta a punta,
pero los datos se guardan en el navegador y el pago es simulado.

- **Marca provisional.** El nombre Marea, el logo y los colores son de ejemplo.
  Se cambian en `src/brand.ts`, en las variables de color al inicio de `src/index.css`
  y en `src/ui/Logo.tsx`.
- **Productos, zonas y domiciliarios de ejemplo** en `src/domain/seed.ts`.
  Los reales los carga la dueña desde el panel.
- **Acceso al panel en la demostración:** `demo@tienda.co` con la contraseña `demo1234`.

## Cómo correrlo

```bash
npm install
npm run dev
```

Tienda en http://localhost:5173 y panel en http://localhost:5173/admin.
Si abres las dos en pestañas del mismo navegador, un pedido hecho en la tienda aparece al instante en el panel.

```bash
npm test
npm run build
```

## Qué falta para salir a producción

1. **Supabase.** Base de datos, inicio de sesión de la dueña y fotos.
   La tienda y el panel hablan con los datos a través de `src/data/store.ts`.
   Hoy lo cumple `LocalStore`, y se agrega un `SupabaseStore` con la misma forma sin tocar las pantallas.
2. **Wompi real.** Con `VITE_WOMPI_PUBLIC_KEY` la tienda manda al cliente al checkout de Wompi.
   La firma la calcula `api/wompi-firma.ts` con `WOMPI_INTEGRITY_SECRET` en Vercel.
   Falta el webhook de Wompi que marca el pedido como pagado en la base de datos.
3. **Marca final** con el manual de marca.
4. **Dominio** y publicación en Vercel.

## Estructura

```
src/
  brand.ts            nombre, textos y contacto de la marca
  index.css           colores, tipografía y piezas compartidas
  domain/             reglas del negocio sin pantallas: precios, pedidos, reportes, datos de ejemplo
  data/               dónde se guardan los datos, carrito y pagos
  shop/               la tienda
  admin/              el panel
  ui/                 íconos, logo, foto de producto y componentes
api/wompi-firma.ts    función de Vercel para la firma de Wompi
tests/                pruebas de la lógica del negocio
```
