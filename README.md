# G&O Market · tienda online

Tienda online para la marca nueva de productos del mar en presentaciones para el hogar.
Tiene dos partes en el mismo proyecto:

- **La tienda** en `/` para los clientes: catálogo por categorías, producto con presentaciones,
  carrito, pago y seguimiento del pedido.
- **El panel** en `/admin` para la dueña: pedidos en tiempo real, productos con fotos y precios,
  categorías, inventario con lista de compras, zonas de domicilio, domiciliarios, reportes en Excel
  y ajustes de la tienda: datos y redes, portada, domicilio gratis, políticas y facturación electrónica.
- **La página del domiciliario** en `/domiciliario/<enlace>`: cada domiciliario ve los pedidos que le asignan
  y marca cuando sale y cuando entrega. La dueña le manda su enlace desde Domicilios.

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

## Conectar Supabase

Sin las variables de Supabase la tienda usa la demostración. Con ellas usa la base de datos real.

1. Crea el proyecto en supabase.com, a nombre del negocio o de Kairo Escala.
2. En **SQL Editor** ejecuta completo `supabase/schema.sql`. Se puede volver a ejecutar sin perder datos.
3. Si quieres arrancar con los productos y zonas de ejemplo, ejecuta también `supabase/datos-ejemplo.sql`.
4. En **Authentication, Users, Add user** crea a la dueña con su correo y una contraseña,
   marcando que el correo ya está confirmado. Después, en SQL Editor:
   ```sql
   insert into public.owners (user_id)
   select id from auth.users where email = 'CORREO-DE-LA-DUENA';
   ```
5. En **Project Settings, API** copia la URL del proyecto y la llave publicable.
   Ponlas en `.env.local` siguiendo `.env.example`, o en las variables de entorno de Vercel.

Qué queda protegido:
- El catálogo lo lee cualquiera. Los costos, los domiciliarios y los pedidos solo los ve la dueña.
- El cliente no escribe en las tablas. Crea el pedido con una función que toma los precios del catálogo,
  así nadie puede cambiar el precio desde el navegador.
- La dueña cambia el estado y el domiciliario de un pedido, y marca su factura como emitida, pero no lo que se pagó.
- El inventario solo lo ve la dueña. Se descuenta al aprobarse el pago, vuelve si el pedido se cancela,
  y cada entrada, conteo, venta y devolución queda anotada. La tienda solo sabe qué está agotado.
- Mientras no esté Wompi, los pagos de prueba se aprueban sin cobrar. Se apagan al conectar Wompi.

**Cuando el esquema cambia**, se vuelve a ejecutar completo `supabase/schema.sql` en el SQL Editor,
antes de publicar el código nuevo. Agrega lo que falta sin borrar datos.
Para darle existencias de ejemplo a los productos de ejemplo, sin tocar nada más, está `supabase/inventario-ejemplo.sql`.

**Correos al cliente.** Al aprobarse el pago le llega el comprobante, y al entregarse, el aviso de entrega.
Los manda `api/correo.ts` con Resend. Para activarlos, cuando la tienda tenga dominio:
1. Crear la cuenta en resend.com, agregar el dominio y poner en el DNS los registros que pide.
2. En Vercel, en Environment Variables: `RESEND_API_KEY`, `EMAIL_FROM` con algo como
   `G&O Market <pedidos@dominio.co>`, y `NOTIFY_SECRET` con el valor de
   `select secret from private.notify_config;` en el SQL Editor.
3. En el SQL Editor: `update private.notify_config set url = 'https://DOMINIO/api/correo' where id = 1;`

**Facturación electrónica.** Hoy la tienda pide los datos de factura al cliente si se activa en Ajustes,
y la dueña marca cada factura como emitida con su número. Falta conectar un proveedor autorizado
por la DIAN para que se emitan solas, cuando el negocio esté obligado a facturar.

Para probar la base de datos en un Postgres local, sin Supabase:

```bash
bash scripts/probar-base-de-datos.sh
```

## Qué falta para salir a producción

1. **Wompi real.** Con `VITE_WOMPI_PUBLIC_KEY` la tienda manda al cliente al checkout de Wompi.
   La firma la calcula `api/wompi-firma.ts` con `WOMPI_INTEGRITY_SECRET` en Vercel.
   Falta el webhook que marca el pedido como pagado y apagar los pagos de prueba.
2. **Marca final** con el manual de marca.
3. **Dominio** y publicación en Vercel.

## Estructura

```
src/
  brand.ts            nombre, textos y contacto de la marca
  index.css           colores, tipografía y piezas compartidas
  domain/             reglas del negocio sin pantallas: precios, pedidos, reportes, datos de ejemplo
  data/               dónde se guardan los datos: demostración o Supabase, carrito y pagos
  shop/               la tienda
  admin/              el panel
  ui/                 íconos, logo, foto de producto y componentes
supabase/             esquema de la base de datos, datos de ejemplo y sus pruebas
api/wompi-firma.ts    función de Vercel para la firma de Wompi
tests/                pruebas de la lógica del negocio
```
