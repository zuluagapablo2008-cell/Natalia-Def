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
  o := public.place_order('{"customer":{"name":"Ana","phone":"3001234567","email":"ana@correo.co"},"zoneId":"poblado",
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
  base jsonb := '{"customer":{"name":"Ana","phone":"3001234567","email":"ana@correo.co"},"zoneId":"poblado","address":"Calle 1","notes":"",
                  "items":[{"productId":"salmon-filete","presentationId":"1kg","qty":1}]}';
  cases text[][] := array[
    array['{"zoneId":"luna"}', 'zona'],
    array['{"address":"  "}', 'dirección'],
    array['{"customer":{"name":"Ana","phone":"12","email":"ana@correo.co"}}', 'celular'],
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

-- Inventario visto por el cliente
reset role;
do $$
declare n int;
begin
  -- El pago aprobado del primer bloque descontó 2 de salmón 1 kg: de 9 quedan 7
  select stock into n from public.inventory where product_id = 'salmon-filete' and presentation_id = '1kg';
  if n <> 7 then raise exception 'FALLA: salmón 1 kg quedó en % y no en 7', n; end if;
  select count(*) into n from public.inventory_movements where kind = 'venta' and product_id = 'salmon-filete' and change = -2;
  if n <> 1 then raise exception 'FALLA: no se anotó la venta'; end if;
  if not (select stock_applied from public.orders where payment_status = 'aprobado' limit 1) then
    raise exception 'FALLA: el pedido no quedó marcado como descontado';
  end if;
  raise notice 'ok: al aprobarse el pago se descuenta el inventario y se anota la venta';
end $$;

set role anon;
do $$
declare o jsonb; msg text; n int;
  base jsonb := '{"customer":{"name":"Ana","phone":"3001234567","email":"ana@correo.co"},"zoneId":"poblado","address":"Calle 1","notes":""}';
begin
  if public._visibles('inventory') > 0 then raise exception 'FALLA: el cliente ve el inventario'; end if;
  if public._visibles('inventory_movements') > 0 then raise exception 'FALLA: el cliente ve los movimientos'; end if;
  select count(*) into n from public.availability() where product_id = 'pulpo' and not available;
  if n <> 1 then raise exception 'FALLA: el pulpo agotado no sale como agotado'; end if;
  select count(*) into n from public.availability() where product_id = 'salmon-filete' and available;
  if n <> 2 then raise exception 'FALLA: el salmón debería estar disponible'; end if;

  begin
    perform public.place_order(base || '{"items":[{"productId":"pulpo","presentationId":"500g","qty":1},{"productId":"salmon-filete","presentationId":"1kg","qty":1}]}', 'pse');
    raise exception 'FALLA: vendió un producto agotado';
  exception when others then
    get stacked diagnostics msg = message_text;
    if msg like 'FALLA%' then raise; end if;
    if position('se agotó' in msg) = 0 then raise exception 'FALLA: agotado dio "%"', msg; end if;
  end;
  begin
    perform public.place_order(base || '{"items":[{"productId":"atun-lomo","presentationId":"1kg","qty":3}]}', 'pse');
    raise exception 'FALLA: vendió más de lo que hay';
  exception when others then
    get stacked diagnostics msg = message_text;
    if msg like 'FALLA%' then raise; end if;
    if position('Solo quedan 2' in msg) = 0 then raise exception 'FALLA: existencias dio "%"', msg; end if;
  end;

  -- Domicilio gratis desde 200.000: dos kits de sushi son 230.000
  o := public.place_order(base || '{"items":[{"productId":"kit-sushi","presentationId":"kit","qty":2}]}', 'nequi');
  if (o ->> 'delivery')::int <> 0 or (o ->> 'total')::int <> 230000 then raise exception 'FALLA: domicilio gratis no aplicó: %', o; end if;
  -- Con la factura apagada en ajustes, los datos de factura se ignoran
  o := public.place_order(base || '{"items":[{"productId":"tilapia-filete","presentationId":"1kg","qty":1}],
         "billing":{"docType":"CC","docNumber":"1234567","name":"Ana","email":"ana@correo.co"}}', 'pse');
  if (o ->> 'delivery')::int <> 8000 then raise exception 'FALLA: domicilio normal %', o ->> 'delivery'; end if;
  if o -> 'billing' <> 'null'::jsonb or o #>> '{invoice,status}' <> 'no_aplica' then raise exception 'FALLA: guardó factura sin estar activa'; end if;
  raise notice 'ok: no vende agotados ni más de lo que hay, aplica domicilio gratis y respeta la factura apagada';
end $$;

reset role;
do $$
declare n int;
begin
  select stock into n from public.inventory where product_id = 'kit-sushi';
  if n <> 3 then raise exception 'FALLA: un pedido sin pagar descontó inventario'; end if;
  raise notice 'ok: un pedido sin pagar no descuenta inventario';
end $$;
update public.settings set billing_enabled = true where id = 1;

set role anon;
do $$
declare o jsonb; msg text;
  base jsonb := '{"customer":{"name":"Ana","phone":"3001234567","email":"ana@correo.co"},"zoneId":"poblado","address":"Calle 1","notes":"",
                  "items":[{"productId":"tilapia-filete","presentationId":"1kg","qty":1}]}';
begin
  o := public.place_order(base || '{"billing":{"docType":"NIT","docNumber":"900.123.456-7","name":"Restaurante SAS","email":"compras@rest.co"}}', 'pse');
  if o #>> '{invoice,status}' <> 'pendiente' then raise exception 'FALLA: la factura no quedó pendiente'; end if;
  if o #>> '{billing,docNumber}' <> '900123456-7' then raise exception 'FALLA: documento %', o #>> '{billing,docNumber}'; end if;
  begin
    perform public.place_order(base || '{"billing":{"docType":"CC","docNumber":"123","name":"Ana","email":"ana@correo.co"}}', 'pse');
    raise exception 'FALLA: aceptó un documento inválido';
  exception when others then
    get stacked diagnostics msg = message_text;
    if msg like 'FALLA%' then raise; end if;
    if position('número de documento' in msg) = 0 then raise exception 'FALLA: factura dio "%"', msg; end if;
  end;
  begin
    perform public.place_order(base || '{"billing":{"docType":"CC","docNumber":"1234567","name":"Ana","email":"sin-arroba"}}', 'pse');
    raise exception 'FALLA: aceptó un correo de factura inválido';
  exception when others then
    get stacked diagnostics msg = message_text;
    if msg like 'FALLA%' then raise; end if;
  end;
  begin
    perform public.inventory_record('pulpo', '500g', 'entrada', 99, '', null);
    raise exception 'FALLA: el cliente cambió el inventario';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok: con la factura activa guarda los datos, valida el documento y el correo, y el cliente no toca el inventario';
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

-- Inventario manejado por la dueña
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
do $$
declare n int; oid uuid; msg text;
begin
  -- Entrada y ajuste por conteo
  n := public.inventory_record('pulpo', '500g', 'entrada', 5, 'Compra a proveedor', 39000);
  if n <> 5 then raise exception 'FALLA: entrada dejó %', n; end if;
  n := public.inventory_record('pulpo', '500g', 'ajuste', 3, 'Conteo del viernes');
  if n <> 3 then raise exception 'FALLA: ajuste dejó %', n; end if;
  select count(*) into n from public.inventory_movements where product_id = 'pulpo';
  if n <> 2 then raise exception 'FALLA: % movimientos del pulpo', n; end if;
  -- Empezar a controlar algo que no se controlaba
  perform public.inventory_config('soya', '250ml', true, 4);
  select min_stock into n from public.inventory where product_id = 'soya';
  if n <> 4 then raise exception 'FALLA: no quedó el mínimo'; end if;
  begin
    perform public.inventory_config('soya', 'no-existe', true, 1);
    raise exception 'FALLA: aceptó una presentación que no existe';
  exception when others then
    get stacked diagnostics msg = message_text;
    if msg like 'FALLA%' then raise; end if;
  end;
  begin
    update public.inventory set stock = 999 where product_id = 'soya';
    raise exception 'FALLA: la dueña cambió existencias sin dejar registro';
  exception when insufficient_privilege then null;
  end;

  -- Cancelar un pedido pagado devuelve lo que se había descontado
  select id into oid from public.orders where payment_status = 'aprobado' and stock_applied limit 1;
  update public.orders set status = 'cancelado' where id = oid;
  reset role;
  select stock into n from public.inventory where product_id = 'salmon-filete' and presentation_id = '1kg';
  if n <> 9 then raise exception 'FALLA: al cancelar quedó en % y no en 9', n; end if;
  select count(*) into n from public.inventory_movements where kind = 'devolucion';
  if n <> 1 then raise exception 'FALLA: no se anotó la devolución'; end if;
  set role authenticated;

  -- Factura: la dueña la marca como emitida, pero no cambia los datos que dio el cliente
  update public.orders set invoice_status = 'emitida', invoice_number = 'FE-0001', invoice_at = now()
    where invoice_status = 'pendiente';
  if not found then raise exception 'FALLA: no pudo marcar la factura'; end if;
  begin
    update public.orders set billing = '{}'::jsonb where invoice_status = 'emitida';
    raise exception 'FALLA: la dueña cambió los datos de factura del cliente';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok: la dueña registra entradas y conteos, controla presentaciones nuevas, cancelar devuelve el inventario y marca facturas emitidas';
end $$;

-- Alguien registrado que no es la dueña no toca el inventario
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$
begin
  perform public.inventory_record('pulpo', '500g', 'entrada', 1, '', null);
  raise exception 'FALLA: un usuario cualquiera cambió el inventario';
exception when insufficient_privilege then
  raise notice 'ok: un usuario que no es la dueña no cambia el inventario';
end $$;

-- Domiciliarios con su enlace privado
reset role;
update private.notify_config set url = 'https://tienda.prueba/api/correo' where id = 1;
do $$
declare tok text; tok2 text; oid uuid; o jsonb; ses jsonb; msg text; n int;
begin
  select access_token into tok from public.couriers where id = 'c1';
  select access_token into tok2 from public.couriers where id = 'c2';
  if char_length(tok) < 32 then raise exception 'FALLA: el enlace del domiciliario es muy corto'; end if;
  -- Un pedido pagado nuevo, asignado a c1
  set local role anon;
  o := public.place_order('{"customer":{"name":"Cliente Domicilio","phone":"3001234567","email":"cliente@correo.co"},"zoneId":"poblado",
        "address":"Calle 5 # 6 - 7","notes":"Portería","items":[{"productId":"nori","presentationId":"10","qty":3}]}', 'pse');
  o := public.demo_settle_payment(o ->> 'code', true);
  reset role;
  oid := (o ->> 'id')::uuid;
  select count(*) into n from net.enviados where body ->> 'kind' = 'pago' and body #>> '{order,code}' = o ->> 'code';
  if n <> 1 then raise exception 'FALLA: al pagar no se avisó para el correo'; end if;
  select count(*) into n from net.enviados where headers ->> 'x-notify-secret' = (select secret from private.notify_config);
  if n < 1 then raise exception 'FALLA: el aviso no lleva el secreto'; end if;
  update public.orders set courier_id = 'c1' where id = oid;

  set local role anon;
  ses := public.courier_session(tok);
  if ses #>> '{courier,name}' <> 'Andrés' then raise exception 'FALLA: sesión %', ses -> 'courier'; end if;
  if not exists (select 1 from jsonb_array_elements(ses -> 'orders') e where e ->> 'id' = oid::text) then raise exception 'FALLA: el domiciliario no ve su pedido'; end if;
  if exists (select 1 from jsonb_array_elements(ses -> 'orders') e where (e #>> '{lines,0,unitCost}')::int <> 0) then raise exception 'FALLA: el domiciliario ve costos'; end if;
  ses := public.courier_session(tok2);
  if exists (select 1 from jsonb_array_elements(ses -> 'orders') e where e ->> 'id' = oid::text) then raise exception 'FALLA: otro domiciliario ve el pedido'; end if;
  begin
    perform public.courier_session('enlace-falso-que-no-existe-0000000000');
    raise exception 'FALLA: entró con un enlace falso';
  exception when invalid_authorization_specification then null;
  end;
  begin
    perform public.courier_update(tok2, oid, 'salio');
    raise exception 'FALLA: otro domiciliario movió el pedido';
  exception when others then
    get stacked diagnostics msg = message_text;
    if msg like 'FALLA%' then raise; end if;
  end;
  begin
    perform public.courier_update(tok, oid, 'entregado');
    raise exception 'FALLA: entregó sin haber salido';
  exception when others then
    get stacked diagnostics msg = message_text;
    if msg like 'FALLA%' then raise; end if;
  end;
  o := public.courier_update(tok, oid, 'salio');
  if o ->> 'status' <> 'enviado' then raise exception 'FALLA: no quedó enviado'; end if;
  o := public.courier_update(tok, oid, 'entregado');
  if o ->> 'status' <> 'entregado' then raise exception 'FALLA: no quedó entregado'; end if;
  if (o -> 'history' -> -1 ->> 'by') <> 'Andrés' then raise exception 'FALLA: el historial no dice quién entregó'; end if;
  reset role;
  select count(*) into n from net.enviados where body ->> 'kind' = 'entrega' and body #>> '{order,id}' = oid::text;
  if n <> 1 then raise exception 'FALLA: al entregar no se avisó para el correo'; end if;
  select count(*) into n from net.enviados where body #>> '{order,id}' = oid::text;
  if n <> 2 then raise exception 'FALLA: % avisos en vez de 2: salir no debe mandar correo', n; end if;

  -- El cliente no puede leer la configuración de correos
  set local role anon;
  begin
    perform 1 from private.notify_config;
    raise exception 'FALLA: el cliente leyó el secreto de los correos';
  exception when insufficient_privilege then null;
  end;
  reset role;
  raise notice 'ok: cada domiciliario ve y mueve solo sus pedidos con su enlace, y pagar y entregar avisan para el correo con el secreto';
end $$;

-- Un pedido sin correo ya no se acepta
set role anon;
do $$
begin
  perform public.place_order('{"customer":{"name":"Ana","phone":"3001234567","email":""},"zoneId":"poblado","address":"Calle 1","notes":"",
                  "items":[{"productId":"salmon-filete","presentationId":"1kg","qty":1}]}', 'pse');
  raise exception 'FALLA: aceptó un pedido sin correo';
exception when others then
  if sqlerrm like 'FALLA%' then raise; end if;
  if position('correo' in sqlerrm) = 0 then raise exception 'FALLA: sin correo dio "%"', sqlerrm; end if;
  raise notice 'ok: el correo es obligatorio para recibir el comprobante';
end $$;
reset role;

-- Un producto apagado ya no se puede comprar
reset role;
set role anon;
reset request.jwt.claim.sub;
do $$
begin
  perform public.place_order('{"customer":{"name":"Ana","phone":"3001234567","email":"ana@correo.co"},"zoneId":"poblado","address":"Calle 1","notes":"",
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
  o := public.place_order('{"customer":{"name":"Ana","phone":"3001234567","email":"ana@correo.co"},"zoneId":"poblado","address":"Calle 1","notes":"",
                  "items":[{"productId":"salmon-filete","presentationId":"1kg","qty":1}]}', 'wompi');
  perform public.demo_settle_payment(o ->> 'code', true);
  raise exception 'FALLA: aprobó un pago de prueba con la opción apagada';
exception when others then
  if sqlerrm like 'FALLA%' then raise; end if;
  raise notice 'ok: sin pagos de prueba no se aprueba nada gratis';
end $$;

reset role;
select 'ok: publicación en vivo con ' || count(*) || ' tablas' as resultado from pg_publication_tables where pubname = 'supabase_realtime';
