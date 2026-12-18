# G&O Market · tienda online

Tienda online para la marca nueva de productos del mar en presentaciones para el hogar.
Tiene dos partes en el mismo proyecto:

- **La tienda** en `/` para los clientes: catálogo por categorías, producto con presentaciones,
  carrito, pago con Wompi o contra entrega, y **Tus pedidos** con el estado de cada pedido y un chat con la tienda.
  El cliente no crea cuenta: el celular recuerda sus pedidos, y desde otro aparato los busca con su código.
- **El panel** en `/admin` para la dueña: pedidos en tiempo real, productos con fotos y precios,
  categorías, inventario con lista de compras, zonas de domicilio, chat con cada cliente, reportes en Excel
  y ajustes de la tienda: datos y redes, portada, domicilio gratis, políticas y facturación electrónica.
- **La página de entrega** en `/entrega/<enlace>`: cada pedido tiene su propio enlace, sin nombre de domiciliario.
  La dueña lo manda por WhatsApp a quien lleve el pedido, por ejemplo el de una aplicación de domicilios.
  Ahí se ve la dirección, lo que lleva y cuánto cobrar si es contra entrega, y se marca cuando sale y cuando entrega.
  El enlace se puede cambiar desde el pedido y deja de servir un día después de entregado.

- **Recetas** en `/recetas`: ideas paso a paso con los productos de la tienda, que se agregan al carrito
  desde la receta. Están en `src/domain/recipes.ts`; para agregar o cambiar una, se edita ese archivo.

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
- El catálogo lo lee cualquiera. Los costos y los pedidos solo los ve la dueña.
  El cliente ve su pedido con su código, y el domiciliario solo el pedido de su enlace.
- El cliente no escribe en las tablas. Crea el pedido con una función que toma los precios del catálogo,
  así nadie puede cambiar el precio desde el navegador.
- La dueña cambia el estado de un pedido y marca su factura como emitida, pero no lo que se pagó.
- Un pago de Wompi solo se marca aprobado desde el servidor, con el aviso firmado de Wompi o consultando
  la transacción, y solo si el valor cobrado es igual al total del pedido.
- Contra entrega: el pedido le llega a la dueña de una vez y queda pagado cuando el domiciliario
  marca la entrega y dice si le pagaron en efectivo o por transferencia.
- El inventario solo lo ve la dueña. Se descuenta al aprobarse el pago, vuelve si el pedido se cancela,
  y cada entrada, conteo, venta y devolución queda anotada. La tienda solo sabe qué está agotado.
- Mientras no esté Wompi, los pagos de prueba se aprueban sin cobrar. Se apagan al conectar Wompi.

**Catálogo real.** `supabase/catalogo-real.sql` borra los productos de ejemplo y carga las categorías y los productos
reales sin precio. Se genera con `node scripts/catalogo-real.ts` desde `src/domain/catalogoReal.ts`.
Un producto sin precio sale en la tienda como "Precio por confirmar" y no se puede comprar hasta que la dueña
le ponga precio en el panel. Las categorías sin productos no aparecen arriba en la tienda.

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

1. **Wompi real.**
   - En Vercel, en Environment Variables: `VITE_WOMPI_PUBLIC_KEY` con la llave pública,
     `WOMPI_INTEGRITY_SECRET` con el secreto de integridad, `WOMPI_EVENTS_SECRET` con el secreto de eventos,
     y `NOTIFY_SECRET` con el valor de `select secret from private.notify_config;`. Luego Redeploy.
   - En el panel de Wompi, URL de eventos: `https://tienda-natalia.vercel.app/api/wompi-evento`.
   - Probar con las llaves de prueba, que empiezan por `pub_test_`, y después cambiar a las de producción.
   - Apagar los pagos de prueba: `update public.settings set demo_payments = false where id = 1;`
2. **Marca final** con el manual de marca.
3. **Dominio** propio en Vercel.

## Estructura

```
src/
  brand.ts            nombre, textos y contacto de la marca
  index.css           colores, tipografía y piezas compartidas
  domain/             reglas del negocio sin pantallas: precios, pedidos, reportes, datos de ejemplo
  data/               dónde se guardan los datos: demostración o Supabase, carrito y pagos
  shop/               la tienda
  admin/              el panel
  delivery/           la página de entrega del domiciliario
  ui/                 íconos, logo, foto de producto y componentes
supabase/             esquema de la base de datos, datos de ejemplo y sus pruebas
api/wompi-firma.ts    firma del pago con el total guardado en la base de datos
api/wompi-evento.ts   aviso de Wompi cuando un pago se aprueba o se rechaza
api/wompi-estado.ts   confirma el pago cuando el cliente vuelve de Wompi
api/correo.ts         correos al cliente con Resend
tests/                pruebas de la lógica del negocio
```

## Cambios de la base de datos sin tocar Supabase

Cada vez que llega a `main` un cambio en `supabase/schema.sql` o un archivo nuevo en `supabase/una-vez/`,
la acción de GitHub **Base de datos** lo aplica sola en Supabase con `scripts/aplicar-base-de-datos.sh`:

1. Ejecuta `supabase/schema.sql`, que se puede repetir sin borrar nada, en una sola transacción.
2. Ejecuta una sola vez cada archivo de `supabase/una-vez/` y lo anota en `private.scripts_aplicados`.

Si algo falla, no queda nada a medias. Para que funcione hay que guardar una vez en GitHub, en
Settings, Secrets and variables, Actions, el secreto `SUPABASE_DB_URL` con la cadena de conexión
del Session pooler de Supabase, con la contraseña de la base de datos. Sin ese secreto la acción
avisa y no hace nada. Quien pueda escribir en este repositorio puede cambiar la base de datos.

Como Vercel publica al mismo tiempo, un cambio de código que necesite columnas nuevas puede quedar
unos segundos antes que la base. Para esos casos conviene subir primero el cambio de la base y después el código.

## Recetas

La parte explicativa de cada receta, con introducción, utensilios, títulos de los pasos, consejos y
cómo guardarla, está en `src/domain/recipeExtras.ts`. Las pruebas revisan que ninguna receta quede sin ella.
