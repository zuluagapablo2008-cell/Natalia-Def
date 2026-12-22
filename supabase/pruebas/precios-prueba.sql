-- Prueba de supabase/precios-prueba.sql: pone precios donde faltan y respeta los de la dueña.
\set QUIET on
\i supabase/precios-prueba.sql
\i supabase/precios-prueba.sql
do $$
declare n int;
begin
  if (select (presentations -> 0 ->> 'price')::int from public.products where id = 'camaron-grande') <> 52000 then
    raise exception 'FALLA: los precios de prueba cambiaron un precio que ya existía';
  end if;
  if (select (presentations -> 0 ->> 'price')::int from public.products where id = 'basa-filete') <> 28000 then
    raise exception 'FALLA: la basa no quedó con su precio de prueba';
  end if;
  select count(*) into n from public.products p, jsonb_array_elements(p.presentations) e
    where p.id in ('camaron-mediano','langostino-16-20','atun-steak','papas-francesas','camarones-apanados') and (e->>'price')::int = 0;
  if n <> 0 then raise exception 'FALLA: quedaron % presentaciones sin precio', n; end if;
  if (select (costs ->> '1kg')::int from public.product_costs where product_id = 'basa-filete') <> 18200 then
    raise exception 'FALLA: la basa no quedó con su costo aproximado';
  end if;
  raise notice 'ok: los precios de prueba llenan lo que falta, no tocan precios puestos y se pueden repetir';
end $$;
