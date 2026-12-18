-- =============================================================================
-- Tienda online · base de datos en Supabase
--
-- Configuración, una sola vez por proyecto:
--   1. SQL Editor → ejecutar este archivo completo. Se puede volver a ejecutar sin perder datos.
--   2. Opcional: ejecutar datos-ejemplo.sql para arrancar con productos y zonas de ejemplo.
--   3. Authentication → Users → Add user con el correo y la contraseña de la dueña, y luego:
--        insert into public.owners (user_id)
--        select id from auth.users where email = 'CORREO-DE-LA-DUENA';
--   4. En Vercel o en .env.local: VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY.
--
-- Seguridad:
--   * Cualquiera puede LEER el catálogo: ajustes, categorías, productos y zonas.
--   * Los costos, los domiciliarios y los pedidos solo los ve la dueña.
--   * Los clientes no escriben en las tablas. Crean pedidos con place_order, que calcula
--     los precios con los del catálogo, y consultan el suyo con get_order usando su código.
--   * demo_payments permite aprobar pagos sin cobrar, para probar. Se apaga al conectar Wompi.
--   * El inventario solo lo ve la dueña. La tienda solo sabe si algo está disponible o agotado.
--     Se descuenta al aprobarse el pago y se devuelve si el pedido se cancela.
--   * Cada pedido tiene un enlace privado para el domiciliario: ve solo ese pedido, cuánto cobrar,
--     y marca cuando sale y cuando entrega. No hace falta saber quién es.
--   * Pago con Wompi o contra entrega. Los pagos de Wompi los confirma payment_update, que solo
--     acepta el secreto de private.notify_config, el mismo que conocen las funciones de Vercel.
--   * Cada pedido tiene un chat entre el cliente, que entra con su código, y la tienda.
--   * Al aprobarse el pago y al entregarse el pedido, la base de datos avisa a la tienda en Vercel
--     para que le mande el correo al cliente. Se configura en private.notify_config.
-- =============================================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------ ajustes --
create table if not exists public.settings (
  id            smallint primary key default 1 check (id = 1),
  open          boolean not null default true,
  notice        text not null default '' check (char_length(notice) <= 200),
  hours         text not null default 'Lunes a sábado de 9 de la mañana a 6 de la tarde' check (char_length(hours) <= 120),
  min_order     integer not null default 0 check (min_order >= 0),
  whatsapp      text not null default '' check (char_length(whatsapp) <= 20),
  demo_payments boolean not null default true,
  updated_at    timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

-- Ajustes agregados después: datos de la tienda, portada, domicilio gratis, inventario, políticas y facturación.
alter table public.settings add column if not exists store_name         text not null default 'G&O Market' check (char_length(store_name) between 1 and 60);
alter table public.settings add column if not exists tagline            text not null default 'Del mar a tu cocina' check (char_length(tagline) <= 80);
alter table public.settings add column if not exists hero_title         text not null default 'Salmón y mariscos frescos, en tu puerta hoy' check (char_length(hero_title) <= 120);
alter table public.settings add column if not exists hero_text          text not null default 'Cortes listos para cocinar en casa, empacados al vacío y entregados en frío.' check (char_length(hero_text) <= 240);
alter table public.settings add column if not exists closed_message     text not null default '' check (char_length(closed_message) <= 200);
alter table public.settings add column if not exists city               text not null default 'Medellín' check (char_length(city) <= 60);
alter table public.settings add column if not exists address            text not null default '' check (char_length(address) <= 160);
alter table public.settings add column if not exists email              text not null default '' check (char_length(email) <= 120);
alter table public.settings add column if not exists instagram          text not null default '' check (char_length(instagram) <= 200);
alter table public.settings add column if not exists facebook           text not null default '' check (char_length(facebook) <= 200);
alter table public.settings add column if not exists tiktok             text not null default '' check (char_length(tiktok) <= 200);
alter table public.settings add column if not exists free_delivery_from integer not null default 0 check (free_delivery_from >= 0);
alter table public.settings add column if not exists low_stock_default  integer not null default 3 check (low_stock_default >= 0);
alter table public.settings add column if not exists sell_without_stock boolean not null default false;
alter table public.settings add column if not exists policies           text not null default '' check (char_length(policies) <= 4000);
alter table public.settings add column if not exists billing_enabled    boolean not null default false;
alter table public.settings add column if not exists cod_enabled        boolean not null default true;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------------- dueña --
create table if not exists public.owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.owners where user_id = (select auth.uid()));
$$;

-- ----------------------------------------------------------------- catálogo --
create table if not exists public.categories (
  id       text primary key check (char_length(id) between 1 and 64),
  name     text not null check (char_length(name) between 1 and 60),
  slug     text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  position integer not null default 0
);

create table if not exists public.products (
  id            text primary key check (char_length(id) between 1 and 64),
  name          text not null check (char_length(name) between 1 and 120),
  slug          text not null unique check (slug ~ '^[a-z0-9-]{1,140}$'),
  category_id   text not null references public.categories (id) on delete restrict,
  description   text not null default '' check (char_length(description) <= 2000),
  images        jsonb not null default '[]'::jsonb check (jsonb_typeof(images) = 'array'),
  -- [{ "id": "1kg", "label": "1 kg", "price": 88000 }] · el costo va aparte, en product_costs
  presentations jsonb not null default '[]'::jsonb check (jsonb_typeof(presentations) = 'array'),
  active        boolean not null default true,
  featured      boolean not null default false,
  created_at    timestamptz not null default now()
);
create index if not exists products_category_idx on public.products (category_id);
alter table public.settings add column if not exists hero_product_id text references public.products (id) on delete set null;

-- Costo de cada presentación, { "1kg": 60000 }. Solo lo ve la dueña.
create table if not exists public.product_costs (
  product_id text primary key references public.products (id) on delete cascade,
  costs      jsonb not null default '{}'::jsonb check (jsonb_typeof(costs) = 'object')
);

create table if not exists public.zones (
  id   text primary key check (char_length(id) between 1 and 64),
  name text not null check (char_length(name) between 1 and 80),
  fee  integer not null default 0 check (fee >= 0)
);

create table if not exists public.couriers (
  id    text primary key check (char_length(id) between 1 and 64),
  name  text not null check (char_length(name) between 1 and 80),
  phone text not null check (char_length(phone) between 7 and 20)
);
-- Enlace privado del domiciliario: /domiciliario/<access_token>. La dueña lo cambia si alguien deja de trabajar.
alter table public.couriers add column if not exists access_token text not null
  default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
do $$ begin
  alter table public.couriers add constraint couriers_access_token_key unique (access_token);
exception when duplicate_object or duplicate_table then null; end $$;

-- ------------------------------------------------------------------ pedidos --
create table if not exists public.orders (
  id                uuid primary key default gen_random_uuid(),
  num               bigint generated by default as identity (start with 1001) unique,
  code              text not null unique check (code ~ '^[A-Z0-9]{4,12}$'),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  customer_name     text not null check (char_length(customer_name) between 1 and 120),
  customer_phone    text not null check (char_length(customer_phone) between 7 and 30),
  customer_email    text not null default '' check (char_length(customer_email) <= 200),
  zone_id           text not null,
  zone_name         text not null,
  address           text not null check (char_length(address) between 1 and 300),
  notes             text not null default '' check (char_length(notes) <= 300),
  -- [{ productId, presentationId, name, presentation, qty, unit, unitCost }]
  lines             jsonb not null check (jsonb_typeof(lines) = 'array'),
  subtotal          integer not null check (subtotal >= 0),
  delivery          integer not null default 0 check (delivery >= 0),
  total             integer not null check (total >= 0),
  payment_method    text not null check (payment_method in ('tarjeta', 'pse', 'nequi', 'wompi')),
  payment_status    text not null default 'pendiente' check (payment_status in ('pendiente', 'aprobado', 'rechazado')),
  payment_reference text unique,
  payment_tx        text,
  paid_at           timestamptz,
  status            text not null default 'recibido' check (status in ('recibido', 'preparacion', 'enviado', 'entregado', 'cancelado')),
  courier_id        text references public.couriers (id) on delete set null,
  history           jsonb not null default '[]'::jsonb check (jsonb_typeof(history) = 'array')
);
-- Agregado después: factura electrónica e inventario.
-- billing = { docType: CC | NIT | CE | PP, docNumber, name, email } cuando el cliente pide factura.
alter table public.orders add column if not exists billing        jsonb check (billing is null or jsonb_typeof(billing) = 'object');
alter table public.orders add column if not exists invoice_status text not null default 'no_aplica' check (invoice_status in ('no_aplica', 'pendiente', 'emitida'));
alter table public.orders add column if not exists invoice_number text check (char_length(invoice_number) <= 40);
alter table public.orders add column if not exists invoice_at     timestamptz;
-- true cuando ya se descontó del inventario, para no descontar dos veces ni devolver lo que no salió.
alter table public.orders add column if not exists stock_applied  boolean not null default false;
-- Agregado después: pago contra entrega, enlace del domiciliario por pedido y chat.
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('tarjeta', 'pse', 'nequi', 'wompi', 'contraentrega'));
alter table public.orders add column if not exists cash_method     text check (cash_method in ('efectivo', 'transferencia'));
alter table public.orders add column if not exists delivery_token  text not null
  default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
do $$ begin
  alter table public.orders add constraint orders_delivery_token_key unique (delivery_token);
exception when duplicate_object or duplicate_table then null; end $$;
alter table public.orders add column if not exists owner_unread    integer not null default 0;
alter table public.orders add column if not exists customer_unread integer not null default 0;

-- Mensajes entre el cliente y la tienda, por pedido.
create table if not exists public.order_messages (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  sender     text not null check (sender in ('cliente', 'tienda')),
  body       text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists order_messages_order_idx on public.order_messages (order_id, id);
create index if not exists orders_paid_idx on public.orders (payment_status, num desc);
create index if not exists orders_updated_idx on public.orders (updated_at desc);

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- --------------------------------------------------------------- inventario --
-- Existencias por presentación. Una presentación sin fila aquí no se controla: siempre está disponible.
create table if not exists public.inventory (
  product_id      text not null references public.products (id) on delete cascade,
  presentation_id text not null check (char_length(presentation_id) between 1 and 64),
  tracked         boolean not null default true,
  stock           integer not null default 0,
  min_stock       integer not null default 3 check (min_stock >= 0),
  updated_at      timestamptz not null default now(),
  primary key (product_id, presentation_id)
);

drop trigger if exists inventory_touch on public.inventory;
create trigger inventory_touch before update on public.inventory
  for each row execute function public.touch_updated_at();

-- Cada entrada y salida queda anotada: ventas, devoluciones por cancelación, compras y ajustes de conteo.
create table if not exists public.inventory_movements (
  id              bigint generated always as identity primary key,
  product_id      text not null references public.products (id) on delete cascade,
  presentation_id text not null,
  change          integer not null,
  stock_after     integer not null,
  kind            text not null check (kind in ('venta', 'devolucion', 'entrada', 'ajuste')),
  note            text not null default '' check (char_length(note) <= 200),
  unit_cost       integer check (unit_cost >= 0),
  order_num       bigint,
  created_at      timestamptz not null default now()
);
create index if not exists inventory_movements_item_idx on public.inventory_movements (product_id, presentation_id, id desc);

-- ---------------------------------------------------------------------- RLS --
alter table public.settings      enable row level security;
alter table public.owners        enable row level security;
alter table public.categories    enable row level security;
alter table public.products      enable row level security;
alter table public.product_costs enable row level security;
alter table public.zones         enable row level security;
alter table public.couriers      enable row level security;
alter table public.orders        enable row level security;
alter table public.inventory     enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.order_messages enable row level security;

-- Catálogo: lectura pública, escritura de la dueña.
do $$
declare t text;
begin
  foreach t in array array['categories', 'products', 'zones'] loop
    execute format('drop policy if exists %1$s_read on public.%1$s', t);
    execute format('create policy %1$s_read on public.%1$s for select to anon, authenticated using (true)', t);
    execute format('drop policy if exists %1$s_owner on public.%1$s', t);
    execute format('create policy %1$s_owner on public.%1$s for all to authenticated
                    using ((select public.is_owner())) with check ((select public.is_owner()))', t);
  end loop;
  -- Solo la dueña: costos y domiciliarios.
  foreach t in array array['product_costs', 'couriers'] loop
    execute format('drop policy if exists %1$s_owner on public.%1$s', t);
    execute format('create policy %1$s_owner on public.%1$s for all to authenticated
                    using ((select public.is_owner())) with check ((select public.is_owner()))', t);
  end loop;
end $$;

drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings for select to anon, authenticated using (true);
drop policy if exists settings_owner_update on public.settings;
create policy settings_owner_update on public.settings for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

drop policy if exists inventory_owner_read on public.inventory;
create policy inventory_owner_read on public.inventory for select to authenticated using ((select public.is_owner()));
drop policy if exists inventory_movements_owner_read on public.inventory_movements;
create policy inventory_movements_owner_read on public.inventory_movements for select to authenticated using ((select public.is_owner()));

drop policy if exists order_messages_owner_read on public.order_messages;
create policy order_messages_owner_read on public.order_messages for select to authenticated using ((select public.is_owner()));

drop policy if exists orders_owner_read on public.orders;
create policy orders_owner_read on public.orders for select to authenticated using ((select public.is_owner()));
drop policy if exists orders_owner_update on public.orders;
create policy orders_owner_update on public.orders for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- Permisos explícitos, para que funcione aunque el proyecto no exponga las tablas nuevas por su cuenta.
-- Quién puede ver o cambiar cada fila lo deciden las reglas de arriba.
grant usage on schema public to anon, authenticated;
grant select on public.settings, public.categories, public.products, public.zones to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.zones to authenticated;
grant select, insert, update, delete on public.product_costs, public.couriers to authenticated;
grant update on public.settings to authenticated;
grant select on public.orders to authenticated;
-- El inventario se lee directo, pero solo cambia con las funciones de más abajo, para que cada cambio quede anotado.
grant select on public.inventory, public.inventory_movements to authenticated;
revoke insert, update, delete, truncate on public.inventory, public.inventory_movements from anon, authenticated;
-- Los mensajes se leen directo, pero se escriben con las funciones de chat, que llevan la cuenta de los no leídos.
grant select on public.order_messages to authenticated;
revoke insert, update, delete, truncate on public.order_messages from anon, authenticated;

-- Defensa extra: nadie crea ni borra pedidos directo, ni toca la lista de dueñas, ni sus columnas de pago.
revoke all on public.owners from anon, authenticated;
revoke insert, delete, truncate on public.orders from anon, authenticated;
revoke update on public.orders from anon;
revoke insert, delete, truncate on public.settings from anon, authenticated;
revoke update on public.settings from anon;
-- La dueña solo cambia el estado, el domiciliario y el historial. Lo del pago y los valores no se tocan.
revoke update on public.orders from authenticated;
grant update (status, courier_id, history, invoice_status, invoice_number, invoice_at, delivery_token, owner_unread) on public.orders to authenticated;

-- ------------------------------------------------------------------ ayudas --
-- El pedido como lo ve el cliente: sin costos ni domiciliario.
create or replace function public._customer_order(o public.orders) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id, 'num', o.num, 'code', o.code, 'createdAt', o.created_at,
    'customer', jsonb_build_object('name', o.customer_name, 'phone', o.customer_phone, 'email', o.customer_email),
    'zoneId', o.zone_id, 'zoneName', o.zone_name, 'address', o.address, 'notes', o.notes,
    'lines', (select coalesce(jsonb_agg(l || '{"unitCost": 0}'::jsonb), '[]'::jsonb) from jsonb_array_elements(o.lines) l),
    'subtotal', o.subtotal, 'delivery', o.delivery, 'total', o.total,
    'payment', jsonb_build_object('method', o.payment_method, 'status', o.payment_status,
                                  'reference', o.payment_reference, 'paidAt', o.paid_at, 'cashMethod', o.cash_method),
    'status', o.status, 'courierId', null, 'history', o.history,
    'billing', o.billing,
    'invoice', jsonb_build_object('status', o.invoice_status, 'number', o.invoice_number, 'at', o.invoice_at)
  );
$$;

create or replace function public._new_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c text;
begin
  loop
    select string_agg(substr(abc, 1 + floor(random() * 32)::int, 1), '') into c from generate_series(1, 6);
    exit when not exists (select 1 from public.orders where code = c);
  end loop;
  return c;
end $$;

-- -------------------------------------------------------------------- RPCs --
-- p = { customer: {name, phone, email}, zoneId, address, notes, items: [{productId, presentationId, qty}] }
create or replace function public.place_order(p jsonb, p_method text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s     public.settings;
  z     public.zones;
  prod  public.products;
  pres  jsonb;
  it    jsonb;
  qty   int;
  price int;
  cost  int;
  v_lines jsonb := '[]'::jsonb;
  v_sub   int := 0;
  v_name  text := trim(coalesce(p #>> '{customer,name}', ''));
  v_phone text := trim(coalesce(p #>> '{customer,phone}', ''));
  v_email text := trim(coalesce(p #>> '{customer,email}', ''));
  v_addr  text := trim(coalesce(p ->> 'address', ''));
  v_bill  jsonb := null;
  v_fee   int;
  inv     public.inventory;
  o public.orders;
begin
  select * into s from public.settings where id = 1;
  if not s.open then raise exception 'La tienda no está recibiendo pedidos en este momento.'; end if;
  if v_name = '' then raise exception 'Escribe tu nombre.'; end if;
  if char_length(regexp_replace(v_phone, '\D', '', 'g')) < 7 then raise exception 'Escribe un celular válido.'; end if;
  if v_email = '' then raise exception 'Escribe tu correo: ahí te llega el comprobante.'; end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Revisa tu correo.'; end if;
  select * into z from public.zones where id = p ->> 'zoneId';
  if not found then raise exception 'Elige tu zona de entrega.'; end if;
  if v_addr = '' then raise exception 'Escribe la dirección de entrega.'; end if;
  if p_method is null or p_method not in ('tarjeta', 'pse', 'nequi', 'wompi', 'contraentrega') then raise exception 'Medio de pago inválido.'; end if;
  if p_method = 'contraentrega' and not s.cod_enabled then raise exception 'El pago contra entrega no está disponible. Paga en línea.'; end if;
  if jsonb_typeof(p -> 'items') is distinct from 'array' or jsonb_array_length(p -> 'items') = 0 then
    raise exception 'Tu carrito está vacío.';
  end if;
  if jsonb_array_length(p -> 'items') > 60 then raise exception 'El pedido tiene demasiados productos.'; end if;

  for it in select value from jsonb_array_elements(p -> 'items') loop
    qty := least(floor(coalesce((it ->> 'qty')::numeric, 0))::int, 50);
    if qty < 1 then raise exception 'Revisa las cantidades de tu carrito.'; end if;

    pres := null;
    select pr.* into prod from public.products pr
      where pr.id = it ->> 'productId' and pr.active
        and exists (select 1 from public.categories c where c.id = pr.category_id);
    if found then
      select e.value into pres from jsonb_array_elements(prod.presentations) as e(value)
        where e.value ->> 'id' = it ->> 'presentationId';
    end if;
    if pres is null then
      raise exception 'Algún producto de tu carrito ya no está disponible. Revisa el carrito.';
    end if;

    if not s.sell_without_stock then
      select * into inv from public.inventory i where i.product_id = prod.id and i.presentation_id = pres ->> 'id';
      if found and inv.tracked and inv.stock < qty then
        if inv.stock <= 0 then
          raise exception '% % se agotó. Quítalo del carrito para continuar.', prod.name, pres ->> 'label';
        end if;
        raise exception 'Solo quedan % de % %. Baja la cantidad en el carrito.', inv.stock, prod.name, pres ->> 'label';
      end if;
    end if;

    price := coalesce((pres ->> 'price')::int, 0);
    if price <= 0 then
      raise exception '% % todavía no tiene precio. Quítalo del carrito para continuar.', prod.name, pres ->> 'label';
    end if;
    cost := coalesce((select (pc.costs ->> (pres ->> 'id'))::int from public.product_costs pc where pc.product_id = prod.id), 0);
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'productId', prod.id, 'presentationId', pres ->> 'id', 'name', prod.name, 'presentation', pres ->> 'label',
      'qty', qty, 'unit', price, 'unitCost', cost));
    v_sub := v_sub + qty * price;
  end loop;

  if v_sub < s.min_order then raise exception 'Tu pedido no alcanza el valor mínimo.'; end if;
  v_fee := case when s.free_delivery_from > 0 and v_sub >= s.free_delivery_from then 0 else z.fee end;

  if s.billing_enabled and jsonb_typeof(p -> 'billing') = 'object' then
    v_bill := jsonb_build_object(
      'docType',   coalesce(p #>> '{billing,docType}', ''),
      'docNumber', left(regexp_replace(coalesce(p #>> '{billing,docNumber}', ''), '[^0-9A-Za-z-]', '', 'g'), 20),
      'name',      left(trim(coalesce(p #>> '{billing,name}', '')), 120),
      'email',     left(trim(coalesce(p #>> '{billing,email}', '')), 200));
    if v_bill ->> 'docType' not in ('CC', 'NIT', 'CE', 'PP') then raise exception 'Elige el tipo de documento para la factura.'; end if;
    if char_length(v_bill ->> 'docNumber') < 5 then raise exception 'Escribe el número de documento para la factura.'; end if;
    if v_bill ->> 'name' = '' then raise exception 'Escribe el nombre o la razón social para la factura.'; end if;
    if v_bill ->> 'email' !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Escribe el correo donde te llega la factura.'; end if;
  end if;

  insert into public.orders (code, customer_name, customer_phone, customer_email, zone_id, zone_name,
                             address, notes, lines, subtotal, delivery, total, payment_method, billing, invoice_status)
  values (public._new_code(), left(v_name, 120), left(v_phone, 30), left(v_email, 200), z.id, z.name,
          left(v_addr, 300), left(trim(coalesce(p ->> 'notes', '')), 300), v_lines, v_sub, v_fee, v_sub + v_fee, p_method,
          v_bill, case when v_bill is null then 'no_aplica' else 'pendiente' end)
  returning * into o;

  if p_method = 'contraentrega' then
    -- Contra entrega: el pedido le llega a la tienda de una vez y el inventario se aparta ya.
    for it in select value from jsonb_array_elements(o.lines) loop
      perform public._stock_move(it ->> 'productId', it ->> 'presentationId', -(it ->> 'qty')::int, 'venta', 'Pedido #' || o.num, o.num);
    end loop;
    update public.orders set payment_reference = o.code || '-' || o.num, stock_applied = true,
      history = jsonb_build_array(jsonb_build_object('status', 'recibido', 'at', now()))
      where id = o.id returning * into o;
  else
    update public.orders set payment_reference = o.code || '-' || o.num where id = o.id returning * into o;
  end if;
  return public._customer_order(o);
end $$;

-- El cliente consulta su pedido con el código: estado, pago y los mensajes con la tienda.
create or replace function public.get_order(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select public._customer_order(o) || jsonb_build_object(
    'unread', o.customer_unread,
    'messages', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'sender', m.sender, 'body', m.body, 'at', m.created_at) order by m.id), '[]'::jsonb)
                 from public.order_messages m where m.order_id = o.id))
  from public.orders o where o.code = upper(trim(p_code));
$$;

-- --------------------------------------------------------------------- chat --
create or replace function public.customer_send_message(p_code text, p_body text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.orders; v_body text := trim(coalesce(p_body, ''));
begin
  select * into o from public.orders where code = upper(trim(p_code));
  if not found then raise exception 'No encontramos ese pedido.'; end if;
  if v_body = '' then raise exception 'Escribe un mensaje.'; end if;
  if char_length(v_body) > 1000 then raise exception 'El mensaje es muy largo.'; end if;
  if (select count(*) from public.order_messages where order_id = o.id and sender = 'cliente' and created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'Enviaste muchos mensajes seguidos. Espera un momento.';
  end if;
  insert into public.order_messages (order_id, sender, body) values (o.id, 'cliente', v_body);
  update public.orders set owner_unread = owner_unread + 1 where id = o.id;
  return public.get_order(o.code);
end $$;

create or replace function public.customer_seen(p_code text) returns void
language sql security definer set search_path = '' as $$
  update public.orders set customer_unread = 0 where code = upper(trim(p_code)) and customer_unread > 0;
$$;

create or replace function public.owner_send_message(p_order uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_body text := trim(coalesce(p_body, ''));
begin
  if not public.is_owner() then raise exception 'Solo la tienda puede responder.' using errcode = '42501'; end if;
  if v_body = '' or char_length(v_body) > 1000 then raise exception 'Revisa el mensaje.'; end if;
  insert into public.order_messages (order_id, sender, body) values (p_order, 'tienda', v_body);
  update public.orders set customer_unread = customer_unread + 1, owner_unread = 0 where id = p_order;
end $$;

revoke all on function public.customer_send_message(text, text) from public;
revoke all on function public.customer_seen(text) from public;
revoke all on function public.owner_send_message(uuid, text) from public, anon;
grant execute on function public.customer_send_message(text, text) to anon, authenticated;
grant execute on function public.customer_seen(text) to anon, authenticated;
grant execute on function public.owner_send_message(uuid, text) to authenticated;

-- Solo para probar mientras no hay Wompi: aprueba o rechaza un pago pendiente sin cobrar.
create or replace function public.demo_settle_payment(p_code text, p_approved boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  if not (select demo_payments from public.settings where id = 1) then
    raise exception 'Los pagos de prueba están desactivados.';
  end if;
  update public.orders set
    payment_status = case when p_approved then 'aprobado' else 'rechazado' end,
    paid_at        = case when p_approved then now() end,
    history        = case when p_approved then jsonb_build_array(jsonb_build_object('status', 'recibido', 'at', now())) else history end
  where code = upper(trim(p_code)) and payment_status = 'pendiente' and payment_method <> 'contraentrega'
  returning * into o;
  if not found then
    select * into o from public.orders where code = upper(trim(p_code));
    if not found then raise exception 'No encontramos ese pedido.'; end if;
  end if;
  return public._customer_order(o);
end $$;

-- --------------------------------------------------------- inventario: reglas --
-- Mueve las existencias de una presentación y lo anota. Solo la usan las funciones de abajo.
create or replace function public._stock_move(p_product text, p_pres text, p_change int, p_kind text,
                                              p_note text, p_order bigint, p_unit_cost int default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_after int;
begin
  update public.inventory set stock = stock + p_change
    where product_id = p_product and presentation_id = p_pres and tracked
    returning stock into v_after;
  if found then
    insert into public.inventory_movements (product_id, presentation_id, change, stock_after, kind, note, unit_cost, order_num)
    values (p_product, p_pres, p_change, v_after, p_kind, left(coalesce(p_note, ''), 200), p_unit_cost, p_order);
  end if;
end $$;

-- Descuenta al aprobarse el pago y devuelve si se cancela, sea quien sea el que cambie el pedido.
create or replace function public._orders_stock() returns trigger
language plpgsql security definer set search_path = '' as $$
declare l jsonb;
begin
  if new.payment_status = 'aprobado' and old.payment_status <> 'aprobado' and new.status <> 'cancelado' and not new.stock_applied then
    for l in select value from jsonb_array_elements(new.lines) loop
      if exists (select 1 from public.products where id = l ->> 'productId') then
        perform public._stock_move(l ->> 'productId', l ->> 'presentationId', -(l ->> 'qty')::int, 'venta', 'Pedido #' || new.num, new.num);
      end if;
    end loop;
    new.stock_applied := true;
  elsif new.status = 'cancelado' and old.status <> 'cancelado' and new.stock_applied then
    for l in select value from jsonb_array_elements(new.lines) loop
      if exists (select 1 from public.products where id = l ->> 'productId') then
        perform public._stock_move(l ->> 'productId', l ->> 'presentationId', (l ->> 'qty')::int, 'devolucion', 'Pedido #' || new.num || ' cancelado', new.num);
      end if;
    end loop;
    new.stock_applied := false;
  end if;
  return new;
end $$;

drop trigger if exists orders_stock on public.orders;
create trigger orders_stock before update on public.orders
  for each row execute function public._orders_stock();

-- La dueña decide qué presentaciones controla y desde cuántas unidades avisa.
create or replace function public.inventory_config(p_product text, p_pres text, p_tracked boolean, p_min int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Solo la dueña puede cambiar el inventario.' using errcode = '42501'; end if;
  if not exists (select 1 from public.products pr, jsonb_array_elements(pr.presentations) e
                 where pr.id = p_product and e ->> 'id' = p_pres) then
    raise exception 'Esa presentación ya no existe.';
  end if;
  insert into public.inventory (product_id, presentation_id, tracked, min_stock)
  values (p_product, p_pres, p_tracked, greatest(coalesce(p_min, 0), 0))
  on conflict (product_id, presentation_id) do update set tracked = excluded.tracked, min_stock = excluded.min_stock;
end $$;

-- Entrada de mercancía (suma) o ajuste por conteo (deja el número exacto que se contó).
create or replace function public.inventory_record(p_product text, p_pres text, p_kind text, p_qty int,
                                                   p_note text default '', p_unit_cost int default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare cur int; v_change int;
begin
  if not public.is_owner() then raise exception 'Solo la dueña puede cambiar el inventario.' using errcode = '42501'; end if;
  if p_kind not in ('entrada', 'ajuste') then raise exception 'Movimiento inválido.'; end if;
  if p_qty is null or p_qty < 0 or (p_kind = 'entrada' and p_qty = 0) then raise exception 'Revisa la cantidad.'; end if;
  if p_unit_cost is not null and p_unit_cost < 0 then raise exception 'Revisa el costo.'; end if;
  perform public.inventory_config(p_product, p_pres, true,
    coalesce((select min_stock from public.inventory where product_id = p_product and presentation_id = p_pres),
             (select low_stock_default from public.settings where id = 1)));
  update public.inventory set tracked = true where product_id = p_product and presentation_id = p_pres;
  select stock into cur from public.inventory where product_id = p_product and presentation_id = p_pres for update;
  v_change := case when p_kind = 'entrada' then p_qty else p_qty - cur end;
  if v_change <> 0 or p_kind = 'ajuste' then
    perform public._stock_move(p_product, p_pres, v_change, p_kind, p_note, null, p_unit_cost);
  end if;
  return cur + v_change;
end $$;

-- Lo único que la tienda sabe del inventario: si cada presentación se puede comprar.
create or replace function public.availability() returns table (product_id text, presentation_id text, available boolean)
language sql stable security definer set search_path = '' as $$
  select i.product_id, i.presentation_id,
         (not i.tracked) or i.stock > 0 or (select sell_without_stock from public.settings where id = 1)
  from public.inventory i;
$$;

revoke all on function public._stock_move(text, text, int, text, text, bigint, int) from public, anon, authenticated;
revoke all on function public._orders_stock() from public, anon, authenticated;
revoke all on function public.inventory_config(text, text, boolean, int) from public, anon;
revoke all on function public.inventory_record(text, text, text, int, text, int) from public, anon;
revoke all on function public.availability() from public;
grant execute on function public.inventory_config(text, text, boolean, int) to authenticated;
grant execute on function public.inventory_record(text, text, text, int, text, int) to authenticated;
grant execute on function public.availability() to anon, authenticated;

revoke all on function public.place_order(jsonb, text) from public;
revoke all on function public.get_order(text) from public;
revoke all on function public.demo_settle_payment(text, boolean) from public;
revoke all on function public._customer_order(public.orders) from public, anon, authenticated;
revoke all on function public._new_code() from public, anon, authenticated;
grant execute on function public.place_order(jsonb, text) to anon, authenticated;
grant execute on function public.get_order(text) to anon, authenticated;
grant execute on function public.demo_settle_payment(text, boolean) to anon, authenticated;
grant execute on function public.is_owner() to anon, authenticated;

-- ------------------------------------------------------- entrega por pedido --
-- Las funciones del enlace por domiciliario se reemplazaron por el enlace por pedido.
drop function if exists public.courier_session(text);
drop function if exists public.courier_update(text, uuid, text);

-- Lo que ve quien abre el enlace de entrega de un pedido: a dónde va, qué lleva y cuánto cobrar.
create or replace function public.delivery_view(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where delivery_token = p_token and char_length(p_token) >= 32;
  if not found then raise exception 'Este enlace no es válido. Pídele uno nuevo a la tienda.' using errcode = '28000'; end if;
  if o.payment_status <> 'aprobado' and o.payment_method <> 'contraentrega' then
    raise exception 'Este pedido todavía no está confirmado.' using errcode = '28000';
  end if;
  if o.status = 'entregado' and o.updated_at < now() - interval '24 hours' then
    raise exception 'Este enlace ya venció porque el pedido se entregó.' using errcode = '28000';
  end if;
  return public._customer_order(o) || jsonb_build_object(
    'collect', case when o.payment_method = 'contraentrega' and o.payment_status <> 'aprobado' then o.total else 0 end,
    'store', (select jsonb_build_object('name', store_name, 'whatsapp', whatsapp, 'city', city) from public.settings where id = 1));
end $$;

-- Quien lleva el pedido marca que salió y que lo entregó. Si es contra entrega, dice cómo le pagaron.
create or replace function public.delivery_update(p_token text, p_action text, p_cash text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.orders; v_cod boolean;
begin
  select * into o from public.orders where delivery_token = p_token and char_length(p_token) >= 32 for update;
  if not found then raise exception 'Este enlace no es válido. Pídele uno nuevo a la tienda.' using errcode = '28000'; end if;
  if o.payment_status <> 'aprobado' and o.payment_method <> 'contraentrega' then raise exception 'Este pedido todavía no está confirmado.'; end if;
  if o.status = 'cancelado' then raise exception 'Este pedido fue cancelado. No lo entregues.'; end if;
  v_cod := o.payment_method = 'contraentrega' and o.payment_status <> 'aprobado';
  if p_action = 'salio' then
    if o.status not in ('recibido', 'preparacion') then raise exception 'Este pedido ya salió.'; end if;
    update public.orders set status = 'enviado',
      history = history || jsonb_build_array(jsonb_build_object('status', 'enviado', 'at', now(), 'by', 'Domiciliario'))
      where id = o.id returning * into o;
  elsif p_action = 'entregado' then
    if o.status <> 'enviado' then raise exception 'Primero marca que saliste con el pedido.'; end if;
    if v_cod and (p_cash is null or p_cash not in ('efectivo', 'transferencia')) then
      raise exception 'Marca si te pagaron en efectivo o por transferencia.';
    end if;
    update public.orders set status = 'entregado',
      history = history || jsonb_build_array(jsonb_build_object('status', 'entregado', 'at', now(), 'by', 'Domiciliario')),
      payment_status = case when v_cod then 'aprobado' else payment_status end,
      paid_at = case when v_cod then now() else paid_at end,
      cash_method = case when v_cod then p_cash else cash_method end
      where id = o.id returning * into o;
  else
    raise exception 'Acción inválida.';
  end if;
  return public.delivery_view(p_token);
end $$;

revoke all on function public.delivery_view(text) from public;
revoke all on function public.delivery_update(text, text, text) from public;
grant execute on function public.delivery_view(text) to anon, authenticated;
grant execute on function public.delivery_update(text, text, text) to anon, authenticated;

-- ------------------------------------------------------------ correos al cliente --
-- La base de datos le avisa a la función api/correo de Vercel, y esa función manda el correo.
-- Para activarlo, una sola vez en el SQL Editor:
--   update private.notify_config set url = 'https://TU-TIENDA.vercel.app/api/correo' where id = 1;
--   select secret from private.notify_config;   -- y ese valor va en Vercel como NOTIFY_SECRET
do $$ begin
  create extension if not exists pg_net;
exception when others then
  raise notice 'pg_net no está disponible: los correos quedan apagados hasta activarlo.';
end $$;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.notify_config (
  id     smallint primary key default 1 check (id = 1),
  url    text not null default '',
  secret text not null default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
);
insert into private.notify_config (id) values (1) on conflict (id) do nothing;
revoke all on private.notify_config from public, anon, authenticated;
-- Sin reglas de acceso: nadie la lee desde la tienda. Solo la usa la función de abajo, que es de la base de datos.
alter table private.notify_config enable row level security;

-- Archivos de supabase/una-vez/ que ya se ejecutaron. Lo llena scripts/aplicar-base-de-datos.sh.
create table if not exists private.scripts_aplicados (
  nombre      text primary key,
  aplicado_en timestamptz not null default now()
);
revoke all on private.scripts_aplicados from public, anon, authenticated;
alter table private.scripts_aplicados enable row level security;

create or replace function public._orders_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cfg private.notify_config; v_kind text;
begin
  if new.payment_method = 'contraentrega' and old.payment_reference is null and new.payment_reference is not null then v_kind := 'pedido';
  elsif new.status = 'entregado' and old.status <> 'entregado' and new.payment_status = 'aprobado' then v_kind := 'entrega';
  elsif new.payment_status = 'aprobado' and old.payment_status <> 'aprobado' and new.payment_method <> 'contraentrega' then v_kind := 'pago';
  else return null;
  end if;
  if coalesce(new.customer_email, '') = '' then return null; end if;
  select * into cfg from private.notify_config where id = 1;
  if cfg.url is null or cfg.url = '' then return null; end if;
  begin
    perform net.http_post(
      url := cfg.url,
      body := jsonb_build_object(
        'kind', v_kind,
        'order', public._customer_order(new),
        'store', (select jsonb_build_object('name', store_name, 'whatsapp', whatsapp, 'email', email, 'city', city, 'address', address)
                  from public.settings where id = 1)),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', cfg.secret));
  exception when others then
    -- Un problema con el correo nunca puede frenar un pedido.
    raise warning 'No se pudo avisar para el correo del pedido %: %', new.num, sqlerrm;
  end;
  return null;
end $$;

drop trigger if exists orders_notify on public.orders;
create trigger orders_notify after update on public.orders
  for each row execute function public._orders_notify();
revoke all on function public._orders_notify() from public, anon, authenticated;

-- ---------------------------------------------------------------- Wompi --
-- Las funciones de Vercel confirman aquí los pagos de Wompi, con el secreto de private.notify_config.
-- p_status es el de Wompi: APPROVED, DECLINED, VOIDED, ERROR o PENDING.
create or replace function public.payment_update(p_secret text, p_reference text, p_status text, p_tx text, p_amount_cents bigint)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  if p_secret is null or p_secret <> (select secret from private.notify_config where id = 1) then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;
  select * into o from public.orders where payment_reference = p_reference for update;
  if not found then raise exception 'No hay un pedido con esa referencia.'; end if;
  if o.payment_status <> 'pendiente' or o.payment_method = 'contraentrega' then
    return jsonb_build_object('code', o.code, 'status', o.payment_status, 'changed', false);
  end if;
  if p_status = 'APPROVED' then
    if p_amount_cents is distinct from o.total::bigint * 100 then
      raise exception 'El valor pagado no coincide con el pedido #%.', o.num;
    end if;
    update public.orders set payment_status = 'aprobado', paid_at = now(), payment_tx = left(p_tx, 80), payment_method = 'wompi',
      history = jsonb_build_array(jsonb_build_object('status', 'recibido', 'at', now()))
      where id = o.id returning * into o;
  elsif p_status in ('DECLINED', 'VOIDED', 'ERROR') then
    update public.orders set payment_status = 'rechazado', payment_tx = left(p_tx, 80) where id = o.id returning * into o;
  else
    return jsonb_build_object('code', o.code, 'status', o.payment_status, 'changed', false);
  end if;
  return jsonb_build_object('code', o.code, 'status', o.payment_status, 'changed', true);
end $$;

-- La firma de Wompi necesita el total real del pedido, no el que mande el navegador.
create or replace function public.payment_info(p_secret text, p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare o public.orders;
begin
  if p_secret is null or p_secret <> (select secret from private.notify_config where id = 1) then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;
  select * into o from public.orders where code = upper(trim(p_code));
  if not found then raise exception 'No encontramos ese pedido.'; end if;
  return jsonb_build_object('reference', o.payment_reference, 'amountInCents', o.total::bigint * 100, 'status', o.payment_status,
                            'method', o.payment_method, 'name', o.customer_name, 'email', o.customer_email, 'phone', o.customer_phone);
end $$;

revoke all on function public.payment_update(text, text, text, text, bigint) from public;
revoke all on function public.payment_info(text, text) from public;
grant execute on function public.payment_update(text, text, text, text, bigint) to anon, authenticated;
grant execute on function public.payment_info(text, text) to anon, authenticated;

-- ------------------------------------------------------------------- fotos --
insert into storage.buckets (id, name, public) values ('productos', 'productos', true)
  on conflict (id) do update set public = true;

drop policy if exists productos_owner_insert on storage.objects;
create policy productos_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'productos' and (select public.is_owner()));
drop policy if exists productos_owner_update on storage.objects;
create policy productos_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'productos' and (select public.is_owner()));
drop policy if exists productos_owner_delete on storage.objects;
create policy productos_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'productos' and (select public.is_owner()));

-- ---------------------------------------------------------------- en vivo --
do $$
declare t text;
begin
  foreach t in array array['orders', 'products', 'categories', 'zones', 'settings', 'inventory', 'order_messages'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
