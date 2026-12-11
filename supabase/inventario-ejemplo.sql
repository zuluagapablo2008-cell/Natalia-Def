-- Existencias de ejemplo para los productos de ejemplo. Generado por scripts/datos-ejemplo.ts, no editar a mano.
-- No cambia productos, precios ni ajustes. Solo crea las existencias que no existan.

insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'salmon-filete', '500g', true, 14, 4
  where exists (select 1 from public.products where id = 'salmon-filete')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'salmon-filete', '1kg', true, 9, 3
  where exists (select 1 from public.products where id = 'salmon-filete')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'atun-lomo', '500g', true, 6, 3
  where exists (select 1 from public.products where id = 'atun-lomo')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'atun-lomo', '1kg', true, 2, 3
  where exists (select 1 from public.products where id = 'atun-lomo')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'tilapia-filete', '1kg', true, 18, 5
  where exists (select 1 from public.products where id = 'tilapia-filete')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'salmon-ahumado', '200g', true, 11, 4
  where exists (select 1 from public.products where id = 'salmon-ahumado')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'camaron-jumbo', '500g', true, 12, 4
  where exists (select 1 from public.products where id = 'camaron-jumbo')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'camaron-jumbo', '1kg', true, 5, 2
  where exists (select 1 from public.products where id = 'camaron-jumbo')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'langostinos', '1kg', true, 4, 2
  where exists (select 1 from public.products where id = 'langostinos')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'pulpo', '500g', true, 0, 2
  where exists (select 1 from public.products where id = 'pulpo')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'calamar-anillos', '500g', true, 10, 3
  where exists (select 1 from public.products where id = 'calamar-anillos')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'kit-sushi', 'kit', true, 3, 2
  where exists (select 1 from public.products where id = 'kit-sushi')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'arroz-sushi', '1kg', true, 20, 5
  where exists (select 1 from public.products where id = 'arroz-sushi')
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  select 'nori', '10', true, 25, 6
  where exists (select 1 from public.products where id = 'nori')
  on conflict (product_id, presentation_id) do nothing;
