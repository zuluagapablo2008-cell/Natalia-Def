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
create index if not exists orders_paid_idx on public.orders (payment_status, num desc);
create index if not exists orders_updated_idx on public.orders (updated_at desc);

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------- RLS --
alter table public.settings      enable row level security;
alter table public.owners        enable row level security;
alter table public.categories    enable row level security;
alter table public.products      enable row level security;
alter table public.product_costs enable row level security;
alter table public.zones         enable row level security;
alter table public.couriers      enable row level security;
alter table public.orders        enable row level security;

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

-- Defensa extra: nadie crea ni borra pedidos directo, ni toca la lista de dueñas, ni sus columnas de pago.
revoke all on public.owners from anon, authenticated;
revoke insert, delete, truncate on public.orders from anon, authenticated;
revoke update on public.orders from anon;
revoke insert, delete, truncate on public.settings from anon, authenticated;
revoke update on public.settings from anon;
-- La dueña solo cambia el estado, el domiciliario y el historial. Lo del pago y los valores no se tocan.
revoke update on public.orders from authenticated;
grant update (status, courier_id, history) on public.orders to authenticated;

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
                                  'reference', o.payment_reference, 'paidAt', o.paid_at),
    'status', o.status, 'courierId', null, 'history', o.history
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
  o public.orders;
begin
  select * into s from public.settings where id = 1;
  if not s.open then raise exception 'La tienda no está recibiendo pedidos en este momento.'; end if;
  if v_name = '' then raise exception 'Escribe tu nombre.'; end if;
  if char_length(regexp_replace(v_phone, '\D', '', 'g')) < 7 then raise exception 'Escribe un celular válido.'; end if;
  if v_email <> '' and v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Revisa tu correo.'; end if;
  select * into z from public.zones where id = p ->> 'zoneId';
  if not found then raise exception 'Elige tu zona de entrega.'; end if;
  if v_addr = '' then raise exception 'Escribe la dirección de entrega.'; end if;
  if p_method is null or p_method not in ('tarjeta', 'pse', 'nequi', 'wompi') then raise exception 'Medio de pago inválido.'; end if;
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

    price := (pres ->> 'price')::int;
    cost := coalesce((select (pc.costs ->> (pres ->> 'id'))::int from public.product_costs pc where pc.product_id = prod.id), 0);
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'productId', prod.id, 'presentationId', pres ->> 'id', 'name', prod.name, 'presentation', pres ->> 'label',
      'qty', qty, 'unit', price, 'unitCost', cost));
    v_sub := v_sub + qty * price;
  end loop;

  if v_sub < s.min_order then raise exception 'Tu pedido no alcanza el valor mínimo.'; end if;

  insert into public.orders (code, customer_name, customer_phone, customer_email, zone_id, zone_name,
                             address, notes, lines, subtotal, delivery, total, payment_method)
  values (public._new_code(), left(v_name, 120), left(v_phone, 30), left(v_email, 200), z.id, z.name,
          left(v_addr, 300), left(trim(coalesce(p ->> 'notes', '')), 300), v_lines, v_sub, z.fee, v_sub + z.fee, p_method)
  returning * into o;

  update public.orders set payment_reference = o.code || '-' || o.num where id = o.id returning * into o;
  return public._customer_order(o);
end $$;

create or replace function public.get_order(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select public._customer_order(o) from public.orders o where o.code = upper(trim(p_code));
$$;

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
  where code = upper(trim(p_code)) and payment_status = 'pendiente'
  returning * into o;
  if not found then
    select * into o from public.orders where code = upper(trim(p_code));
    if not found then raise exception 'No encontramos ese pedido.'; end if;
  end if;
  return public._customer_order(o);
end $$;

revoke all on function public.place_order(jsonb, text) from public;
revoke all on function public.get_order(text) from public;
revoke all on function public.demo_settle_payment(text, boolean) from public;
revoke all on function public._customer_order(public.orders) from public, anon, authenticated;
revoke all on function public._new_code() from public, anon, authenticated;
grant execute on function public.place_order(jsonb, text) to anon, authenticated;
grant execute on function public.get_order(text) to anon, authenticated;
grant execute on function public.demo_settle_payment(text, boolean) to anon, authenticated;
grant execute on function public.is_owner() to anon, authenticated;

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
  foreach t in array array['orders', 'products', 'categories', 'zones', 'settings'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
