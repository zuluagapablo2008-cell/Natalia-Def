-- Datos de ejemplo para arrancar. Generado por scripts/datos-ejemplo.ts, no editar a mano.
-- Se puede ejecutar varias veces: actualiza lo que ya existe.

update public.settings set notice = 'Domicilio en frío el mismo día para pedidos antes de las 2 de la tarde', hours = 'Lunes a sábado de 9 de la mañana a 6 de la tarde', min_order = 30000,
  free_delivery_from = 200000, policies = 'Entregamos el mismo día los pedidos pagados antes de las 2 de la tarde. Todos los productos viajan congelados o refrigerados. Si algo llega en mal estado, escríbenos por WhatsApp el mismo día con una foto y te lo cambiamos o te devolvemos el dinero.' where id = 1;

insert into public.categories (id, name, slug, position) values ('pescados', 'Pescados', 'pescados', 1)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('mariscos', 'Mariscos', 'mariscos', 2)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('sushi-en-casa', 'Sushi en casa', 'sushi-en-casa', 3)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('despensa', 'Salsas y despensa', 'despensa', 4)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;

insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('salmon-filete', 'Salmón en filete', 'salmon-filete', 'pescados', 'Salmón chileno sin espinas ni piel, porcionado y empacado al vacío. Ideal a la plancha, al horno o para sushi.',
          '[{"id":"500g","label":"500 g","price":46000},{"id":"1kg","label":"1 kg","price":88000}]'::jsonb, true, true)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('salmon-filete', '{"500g":31000,"1kg":60000}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('atun-lomo', 'Lomo de atún aleta amarilla', 'atun-lomo', 'pescados', 'Lomo de atún grado sashimi, color rojo intenso y textura firme. Perfecto sellado o en tartar.',
          '[{"id":"500g","label":"500 g","price":42000},{"id":"1kg","label":"1 kg","price":80000}]'::jsonb, true, true)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('atun-lomo', '{"500g":28000,"1kg":54000}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('tilapia-filete', 'Filete de tilapia roja', 'tilapia-filete', 'pescados', 'Filetes delgados y suaves que se cocinan en minutos. El favorito para el almuerzo de la semana.',
          '[{"id":"1kg","label":"1 kg","price":32000}]'::jsonb, true, false)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('tilapia-filete', '{"1kg":21000}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('salmon-ahumado', 'Salmón ahumado en láminas', 'salmon-ahumado', 'pescados', 'Ahumado en frío y cortado en láminas finas. Listo para tostadas, ensaladas o bagels.',
          '[{"id":"200g","label":"200 g","price":29000}]'::jsonb, true, true)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('salmon-ahumado', '{"200g":18500}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('camaron-jumbo', 'Camarón jumbo pelado', 'camaron-jumbo', 'mariscos', 'Camarón grande, pelado y desvenado, congelado individualmente para que uses solo lo que necesitas.',
          '[{"id":"500g","label":"500 g","price":39000},{"id":"1kg","label":"1 kg","price":74000}]'::jsonb, true, true)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('camaron-jumbo', '{"500g":26000,"1kg":50000}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('langostinos', 'Langostinos enteros', 'langostinos', 'mariscos', 'Langostinos con cabeza, perfectos para la parrilla o un arroz marinero.',
          '[{"id":"1kg","label":"1 kg","price":68000}]'::jsonb, true, false)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('langostinos', '{"1kg":46000}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('pulpo', 'Pulpo cocido', 'pulpo', 'mariscos', 'Tentáculos de pulpo ya cocidos y tiernos. Solo hay que dorarlos y servir.',
          '[{"id":"500g","label":"500 g","price":58000}]'::jsonb, true, false)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('pulpo', '{"500g":39000}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('calamar-anillos', 'Calamar en anillos', 'calamar-anillos', 'mariscos', 'Anillos limpios listos para apanar o saltear con ajo.',
          '[{"id":"500g","label":"500 g","price":24000}]'::jsonb, true, false)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('calamar-anillos', '{"500g":15500}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('kit-sushi', 'Kit sushi para 4', 'kit-sushi', 'sushi-en-casa', 'Todo para hacer sushi en casa: salmón, arroz, alga nori, queso crema, salsa de soya, jengibre y esterilla.',
          '[{"id":"kit","label":"Kit completo","price":115000}]'::jsonb, true, true)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('kit-sushi', '{"kit":72000}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('arroz-sushi', 'Arroz para sushi', 'arroz-sushi', 'sushi-en-casa', 'Arroz japonés de grano corto que queda en su punto pegajoso.',
          '[{"id":"1kg","label":"1 kg","price":18000}]'::jsonb, true, false)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('arroz-sushi', '{"1kg":11000}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('nori', 'Alga nori', 'nori', 'sushi-en-casa', 'Hojas tostadas para enrollar. Paquete de 10 hojas.',
          '[{"id":"10","label":"10 hojas","price":14000}]'::jsonb, true, false)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('nori', '{"10":8000}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('soya', 'Salsa de soya', 'soya', 'despensa', 'Salsa de soya japonesa de fermentación natural.',
          '[{"id":"250ml","label":"250 ml","price":12000}]'::jsonb, true, false)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('soya', '{"250ml":7000}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('ponzu', 'Salsa ponzu', 'ponzu', 'despensa', 'Cítrica y ligera, ideal para pescados crudos y a la plancha.',
          '[{"id":"250ml","label":"250 ml","price":19000}]'::jsonb, true, false)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, category_id = excluded.category_id,
    description = excluded.description, presentations = excluded.presentations, featured = excluded.featured;
insert into public.product_costs (product_id, costs) values ('ponzu', '{"250ml":11500}'::jsonb)
  on conflict (product_id) do update set costs = excluded.costs;

insert into public.zones (id, name, fee) values ('poblado', 'El Poblado', 8000)
  on conflict (id) do update set name = excluded.name, fee = excluded.fee;
insert into public.zones (id, name, fee) values ('laureles', 'Laureles y Estadio', 8000)
  on conflict (id) do update set name = excluded.name, fee = excluded.fee;
insert into public.zones (id, name, fee) values ('envigado', 'Envigado', 10000)
  on conflict (id) do update set name = excluded.name, fee = excluded.fee;
insert into public.zones (id, name, fee) values ('sabaneta', 'Sabaneta', 12000)
  on conflict (id) do update set name = excluded.name, fee = excluded.fee;
insert into public.zones (id, name, fee) values ('belen', 'Belén', 9000)
  on conflict (id) do update set name = excluded.name, fee = excluded.fee;
insert into public.zones (id, name, fee) values ('centro', 'Centro y alrededores', 9000)
  on conflict (id) do update set name = excluded.name, fee = excluded.fee;

-- Existencias de ejemplo. Solo se crean si no existen, para no pisar un conteo real.
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('salmon-filete', '500g', true, 14, 4)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('salmon-filete', '1kg', true, 9, 3)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('atun-lomo', '500g', true, 6, 3)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('atun-lomo', '1kg', true, 2, 3)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('tilapia-filete', '1kg', true, 18, 5)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('salmon-ahumado', '200g', true, 11, 4)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('camaron-jumbo', '500g', true, 12, 4)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('camaron-jumbo', '1kg', true, 5, 2)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('langostinos', '1kg', true, 4, 2)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('pulpo', '500g', true, 0, 2)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('calamar-anillos', '500g', true, 10, 3)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('kit-sushi', 'kit', true, 3, 2)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('arroz-sushi', '1kg', true, 20, 5)
  on conflict (product_id, presentation_id) do nothing;
insert into public.inventory (product_id, presentation_id, tracked, stock, min_stock)
  values ('nori', '10', true, 25, 6)
  on conflict (product_id, presentation_id) do nothing;

insert into public.couriers (id, name, phone) values ('c1', 'Andrés', '573000000001')
  on conflict (id) do update set name = excluded.name, phone = excluded.phone;
insert into public.couriers (id, name, phone) values ('c2', 'Camila', '573000000002')
  on conflict (id) do update set name = excluded.name, phone = excluded.phone;
