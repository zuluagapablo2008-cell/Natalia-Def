-- Pruebas de schema.sql. Cada bloque falla con un mensaje claro si algo no cumple.
\set ON_ERROR_STOP on
\set QUIET on

-- La dueña de prueba
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'duena@prueba.co'),
                                          ('00000000-0000-0000-0000-00000000000b', 'otro@prueba.co');
insert into public.owners (user_id) values ('00000000-0000-0000-0000-00000000000a');

-- Cuántas filas ve el rol actual. -1 si ni siquiera puede consultar la tabla.
create or replace function public._visibles(t text) returns int language plpgsql as $$
declare n int;
begin
  execute format('select count(*) from public.%I', t) into n;
  return n;
exception when insufficient_privilege then return -1;
end $$;
grant execute on function public._visibles(text) to anon, authenticated;

-- ------------------------------------------------------------ como cliente
set role anon;
reset request.jwt.claim.sub;

do $$
declare o jsonb; n int;
begin
  -- Lee el catálogo
  select count(*) into n from public.products;
  if n = 0 then raise exception 'FALLA: el cliente no ve productos'; end if;

  -- No ve costos, domiciliarios ni pedidos
  if public._visibles('product_costs') > 0 then raise exception 'FALLA: el cliente ve costos'; end if;
  if public._visibles('couriers') > 0 then raise exception 'FALLA: el cliente ve domiciliarios'; end if;
  if public._visibles('orders') > 0 then raise exception 'FALLA: el cliente ve pedidos'; end if;

  -- Crea un pedido: el precio lo pone la base, aunque el navegador mande otro
  o := public.place_order('{"customer":{"name":"Ana","phone":"3001234567","email":""},"zoneId":"poblado",
        "address":"Calle 10 # 20 - 30","notes":"","items":[{"productId":"salmon-filete","presentationId":"1kg","qty":2,"unit":1}]}', 'tarjeta');
  if (o ->> 'subtotal')::int <> 176000 then raise exception 'FALLA: subtotal % en vez de 176000', o ->> 'subtotal'; end if;
  if (o ->> 'delivery')::int <> 8000 then raise exception 'FALLA: domicilio %', o ->> 'delivery'; end if;
  if (o ->> 'total')::int <> 184000 then raise exception 'FALLA: total %', o ->> 'total'; end if;
  if (o #>> '{lines,0,unitCost}')::int <> 0 then raise exception 'FALLA: el cliente recibe el costo'; end if;
  if o #>> '{payment,status}' <> 'pendiente' then raise exception 'FALLA: el pedido nace pagado'; end if;
  if (o ->> 'num')::int < 1001 then raise exception 'FALLA: numeración %', o ->> 'num'; end if;

  -- Lo encuentra con su código, en minúsculas también
  if public.get_order(lower(o ->> 'code')) is null then raise exception 'FALLA: get_order no lo encuentra'; end if;
  if public.get_order('NOEXISTE') is not null then raise exception 'FALLA: get_order inventa pedidos'; end if;

  -- Pago de prueba
  o := public.demo_settle_payment(o ->> 'code', true);
  if o #>> '{payment,status}' <> 'aprobado' then raise exception 'FALLA: no quedó aprobado'; end if;
  if jsonb_array_length(o -> 'history') <> 1 then raise exception 'FALLA: historial %', o -> 'history'; end if;
  -- Un segundo intento no lo cambia
  o := public.demo_settle_payment(o ->> 'code', false);
  if o #>> '{payment,status}' <> 'aprobado' then raise exception 'FALLA: se pudo cambiar un pago aprobado'; end if;
  raise notice 'ok: cliente crea pedido con precios del catálogo y lo paga en prueba';
end $$;

-- Errores que ve el cliente
do $$
declare msg text;
  base jsonb := '{"customer":{"name":"Ana","phone":"3001234567","email":""},"zoneId":"poblado","address":"Calle 1","notes":"",
                  "items":[{"productId":"salmon-filete","presentationId":"1kg","qty":1}]}';
  cases text[][] := array[
    array['{"zoneId":"luna"}', 'zona'],
    array['{"address":"  "}', 'dirección'],
    array['{"customer":{"name":"Ana","phone":"12","email":""}}', 'celular'],
    array['{"items":[]}', 'vacío'],
    array['{"items":[{"productId":"soya","presentationId":"250ml","qty":1}]}', 'mínimo'],
    array['{"items":[{"productId":"salmon-filete","presentationId":"2kg","qty":1}]}', 'disponible'],
    array['{"items":[{"productId":"salmon-filete","presentationId":"1kg","qty":0}]}', 'cantidades']
  ];
  i int;
begin
  for i in 1 .. array_length(cases, 1) loop
    begin
      perform public.place_order(base || cases[i][1]::jsonb, 'pse');
      raise exception 'FALLA: aceptó %', cases[i][1];
    exception when others then
      get stacked diagnostics msg = message_text;
      if msg like 'FALLA%' then raise; end if;
      if position(cases[i][2] in msg) = 0 then raise exception 'FALLA: % dio "%"', cases[i][1], msg; end if;
    end;
  end loop;
  raise notice 'ok: rechaza zona, dirección, celular, carrito vacío, mínimo, presentación y cantidad inválidos';
end $$;

-- Intentos indebidos del cliente
do $$
begin
  begin
    insert into public.orders (code, customer_name, customer_phone, zone_id, zone_name, address, lines, subtotal, total, payment_method)
    values ('HACK01', 'x', '3000000000', 'poblado', 'x', 'x', '[]', 0, 0, 'pse');
    raise exception 'FALLA: el cliente insertó un pedido directo';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.products set active = false;
    if found then raise exception 'FALLA: el cliente apagó productos'; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    update public.settings set demo_payments = true;
    raise exception 'FALLA: el cliente cambió ajustes';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok: el cliente no puede escribir en las tablas';
end $$;

-- ------------------------------------------- como alguien registrado que no es dueña
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$
declare n int;
begin
  if public._visibles('orders') > 0 then raise exception 'FALLA: un usuario cualquiera ve pedidos'; end if;
  if public._visibles('product_costs') > 0 then raise exception 'FALLA: un usuario cualquiera ve costos'; end if;
  update public.products set active = false;
  if found then raise exception 'FALLA: un usuario cualquiera apagó productos'; end if;
  begin
    insert into public.owners (user_id) values ('00000000-0000-0000-0000-00000000000b');
    raise exception 'FALLA: un usuario se volvió dueña';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok: un usuario que no es la dueña no ve pedidos ni costos, ni cambia el catálogo, ni se vuelve dueña';
end $$;

-- ------------------------------------------------------------- como la dueña
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
do $$
declare n int; oid uuid; c int;
begin
  if not public.is_owner() then raise exception 'FALLA: is_owner'; end if;
  select count(*) into n from public.orders where payment_status = 'aprobado';
  if n <> 1 then raise exception 'FALLA: la dueña ve % pedidos pagados', n; end if;
  select (costs ->> '1kg')::int into c from public.product_costs where product_id = 'salmon-filete';
  if c <> 60000 then raise exception 'FALLA: costo %', c; end if;

  -- Cambia estado y domiciliario
  select id into oid from public.orders limit 1;
  update public.orders set status = 'preparacion', courier_id = 'c1',
    history = history || '[{"status":"preparacion","at":"2026-12-01T12:00:00Z"}]' where id = oid;
  select count(*) into n from public.orders where id = oid and status = 'preparacion' and updated_at > created_at;
  if n <> 1 then raise exception 'FALLA: no se actualizó el estado'; end if;

  -- No puede tocar el pago ni el total
  begin
    update public.orders set total = 1 where id = oid;
    raise exception 'FALLA: la dueña cambió el total';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.orders set payment_status = 'aprobado' where id = oid;
    raise exception 'FALLA: la dueña cambió el pago';
  exception when insufficient_privilege then null;
  end;

  -- Maneja el catálogo
  insert into public.products (id, name, slug, category_id, presentations) values ('nuevo', 'Nuevo', 'nuevo', 'pescados', '[{"id":"a","label":"1 kg","price":1000}]');
  update public.products set active = false where id = 'atun-lomo';
  update public.settings set open = true where id = 1;
  delete from public.products where id = 'nuevo';
  begin
    delete from public.categories where id = 'pescados';
    raise exception 'FALLA: borró una categoría con productos';
  exception when foreign_key_violation then null;
  end;
  insert into storage.objects (bucket_id, name) values ('productos', 'x/y.jpg');
  raise notice 'ok: la dueña ve pedidos y costos, cambia estados y catálogo, pero no el pago';
end $$;

-- Un producto apagado ya no se puede comprar
reset role;
set role anon;
reset request.jwt.claim.sub;
do $$
begin
  perform public.place_order('{"customer":{"name":"Ana","phone":"3001234567","email":""},"zoneId":"poblado","address":"Calle 1","notes":"",
                  "items":[{"productId":"atun-lomo","presentationId":"1kg","qty":1}]}', 'pse');
  raise exception 'FALLA: vendió un producto apagado';
exception when others then
  if sqlerrm like 'FALLA%' then raise; end if;
  raise notice 'ok: no vende productos apagados';
end $$;

-- Con los pagos de prueba apagados nadie aprueba sin pagar
reset role;
update public.settings set demo_payments = false where id = 1;
set role anon;
do $$
declare o jsonb;
begin
  o := public.place_order('{"customer":{"name":"Ana","phone":"3001234567","email":""},"zoneId":"poblado","address":"Calle 1","notes":"",
                  "items":[{"productId":"salmon-filete","presentationId":"1kg","qty":1}]}', 'wompi');
  perform public.demo_settle_payment(o ->> 'code', true);
  raise exception 'FALLA: aprobó un pago de prueba con la opción apagada';
exception when others then
  if sqlerrm like 'FALLA%' then raise; end if;
  raise notice 'ok: sin pagos de prueba no se aprueba nada gratis';
end $$;

reset role;
select 'ok: publicación en vivo con ' || count(*) || ' tablas' as resultado from pg_publication_tables where pubname = 'supabase_realtime';
