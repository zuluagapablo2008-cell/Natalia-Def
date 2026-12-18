-- Se corre después de pruebas.sql: carga el catálogo real encima de los datos de ejemplo.
\set QUIET on
set client_min_messages = warning;
\i supabase/catalogo-real.sql
-- La dueña le pone precio a un producto y vuelve a ejecutarse el archivo: el precio se conserva.
update public.products set presentations = '[{"id":"1kg","label":"1 kilo","price":52000}]' where id = 'camaron-grande';
\i supabase/catalogo-real.sql
set client_min_messages = notice;
do $$
declare n int;
begin
  select count(*) into n from public.products where id in ('salmon-filete', 'pulpo', 'kit-sushi', 'soya');
  if n <> 0 then raise exception 'FALLA: quedaron % productos de ejemplo', n; end if;
  select count(*) into n from public.products;
  if n <> 19 then raise exception 'FALLA: hay % productos y se esperaban 18 reales y el de la prueba sin precio', n; end if;
  select count(*) into n from public.categories;
  if n <> 9 then raise exception 'FALLA: hay % categorías', n; end if;
  if (select (presentations -> 0 ->> 'price')::int from public.products where id = 'camaron-grande') <> 52000 then
    raise exception 'FALLA: volver a ejecutar el catálogo borró el precio';
  end if;
  if (select (presentations -> 0 ->> 'price')::int from public.products where id = 'basa-filete') <> 0 then
    raise exception 'FALLA: la basa debería llegar sin precio';
  end if;
  select count(*) into n from public.orders;
  if n = 0 then raise exception 'FALLA: se perdieron los pedidos'; end if;
  select count(*) into n from public.inventory where product_id = 'salmon-filete';
  if n <> 0 then raise exception 'FALLA: quedó inventario de un producto borrado'; end if;
  raise notice 'ok: el catálogo real reemplaza los ejemplos, conserva los pedidos y no borra precios al volver a ejecutarse';
end $$;
