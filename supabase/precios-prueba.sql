-- PRECIOS DE PRUEBA para G&O Market, mientras Natalia confirma los reales.
-- Solo pone precio a las presentaciones que todavía están en 0: un precio que ya puso la dueña no se toca.
-- También deja un costo aproximado del 65 % para que los reportes de ganancia tengan números.
-- Se puede ejecutar varias veces. Cuando lleguen los precios reales, ella los cambia desde el panel.

begin;

update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(62000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'camaron-mediano';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(78000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'camaron-grande';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(95000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'langostino-16-20';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(24000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'calamar-anillos-crudos';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(18000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'palmito-surimi';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(98000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'salmon-porcionado';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(92000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'salmon-cubos';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(72000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'atun-cubos';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(32000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'atun-steak';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(34000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'tilapia-filete-5-7';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(28000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'basa-filete';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(38000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'trucha-mariposa';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(19000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'deditos-tilapia-apanados';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(32000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'camarones-apanados';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(26000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'calamar-anillos-apanados';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(22000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'gyozas-cerdo';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(26000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'gyozas-camaron';
update public.products set presentations = (
  select jsonb_agg(case when coalesce((e->>'price')::int, 0) = 0 then jsonb_set(e, '{price}', to_jsonb(28000)) else e end order by n)
  from jsonb_array_elements(presentations) with ordinality as t(e, n))
where id = 'papas-francesas';

-- Costos aproximados, solo para los productos que no tienen ninguno.
insert into public.product_costs (product_id, costs)
select p.id, (select jsonb_object_agg(e->>'id', round((e->>'price')::numeric * 0.65 / 100) * 100) from jsonb_array_elements(p.presentations) e)
from public.products p
where exists (select 1 from jsonb_array_elements(p.presentations) e where (e->>'price')::int > 0)
on conflict (product_id) do update set costs = excluded.costs where public.product_costs.costs = '{}'::jsonb;

commit;
