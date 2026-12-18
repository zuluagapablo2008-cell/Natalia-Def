-- Catálogo real de G&O Market. Generado por scripts/catalogo-real.ts, no editar a mano.
-- Se puede ejecutar varias veces: los productos reales que ya existan no se tocan.

begin;

-- 1. Quitar los productos de ejemplo de la plantilla.
delete from public.products where id in ('salmon-filete', 'atun-lomo', 'tilapia-filete', 'salmon-ahumado', 'camaron-jumbo', 'langostinos', 'pulpo', 'calamar-anillos', 'kit-sushi', 'arroz-sushi', 'nori', 'soya', 'ponzu');

-- 2. Categorías en el orden en que salen arriba en la tienda.
insert into public.categories (id, name, slug, position) values ('mariscos', 'Mariscos', 'mariscos', 1)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('pescados', 'Pescados', 'pescados', 2)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('apanados', 'Apanados', 'apanados', 3)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('gyozas', 'Gyozas', 'gyozas', 4)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('pollo', 'Pollo', 'pollo', 5)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('cerdo', 'Cerdo', 'cerdo', 6)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('sushi-en-casa', 'Sushi en casa', 'sushi-en-casa', 7)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('acompanantes', 'Acompañantes', 'acompanantes', 8)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;
insert into public.categories (id, name, slug, position) values ('despensa', 'Secos y salsas', 'despensa', 9)
  on conflict (id) do update set name = excluded.name, slug = excluded.slug, position = excluded.position;

-- 3. Productos reales, sin precio por ahora: la dueña lo pone desde el panel.
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('camaron-mediano', 'Camarón mediano crudo', 'camaron-mediano', 'mariscos', 'Camarón mediano crudo y congelado. Rinde muy bien en arroces, ceviches, pastas y cazuelas.',
          '[{"id":"1kg","label":"1 kilo","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('camaron-grande', 'Camarón grande crudo', 'camaron-grande', 'mariscos', 'Camarón grande crudo y congelado, de buen tamaño para lucirlo al ajillo, a la plancha o en pasta.',
          '[{"id":"1kg","label":"1 kilo","price":0}]'::jsonb, true, true)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('langostino-16-20', 'Langostino 16/20 crudo', 'langostino-16-20', 'mariscos', 'Langostino crudo de calibre 16 a 20 piezas por libra. Grande y jugoso, ideal a la plancha o a la parrilla.',
          '[{"id":"1kg","label":"1 kilo","price":0}]'::jsonb, true, true)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('calamar-anillos-crudos', 'Anillos de calamar', 'calamar-anillos-crudos', 'mariscos', 'Anillos de calamar limpios y crudos, listos para apanar, saltear o agregar a una cazuela.',
          '[{"id":"1lb","label":"1 libra","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('palmito-surimi', 'Palmito de surimi', 'palmito-surimi', 'mariscos', 'Palitos de surimi con sabor a cangrejo. Ya vienen cocidos: perfectos para ensaladas, sushi y entradas frías.',
          '[{"id":"1lb","label":"1 libra","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('salmon-porcionado', 'Salmón porcionado', 'salmon-porcionado', 'pescados', 'Salmón en porciones individuales, listas para el horno, la sartén o la parrilla.',
          '[{"id":"1kg","label":"1 kilo","price":0}]'::jsonb, true, true)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('salmon-cubos', 'Cubos de salmón', 'salmon-cubos', 'pescados', 'Salmón cortado en cubos parejos. Práctico para bowls, brochetas, salteados y pastas.',
          '[{"id":"1kg","label":"1 kilo","price":0}]'::jsonb, true, true)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('atun-cubos', 'Cubos de lomo de atún', 'atun-cubos', 'pescados', 'Lomo de atún en cubos, listo para bowls, salteados o sellar a la sartén en segundos.',
          '[{"id":"1kg","label":"1 kilo","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('atun-steak', 'Atún steak', 'atun-steak', 'pescados', 'Corte grueso de lomo de atún para sellar por fuera y servir en lonchas, o a la plancha.',
          '[{"id":"1lb","label":"1 libra","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('tilapia-filete-5-7', 'Filete de tilapia 5/7', 'tilapia-filete-5-7', 'pescados', 'Filetes de tilapia de 5 a 7 onzas, suaves y sin espinas. Se cocinan en minutos.',
          '[{"id":"1kg","label":"1 kilo","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('basa-filete', 'Filete de basa', 'basa-filete', 'pescados', 'Filete blanco de sabor suave y textura tierna. Muy bueno en salsas, sudados y al horno.',
          '[{"id":"1kg","label":"1 kilo","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('trucha-mariposa', 'Trucha mariposa', 'trucha-mariposa', 'pescados', 'Trucha abierta en mariposa y sin espinas centrales, lista para el horno o la sartén.',
          '[{"id":"1kg","label":"1 kilo","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('deditos-tilapia-apanados', 'Deditos de tilapia apanados finas hierbas', 'deditos-tilapia-apanados', 'apanados', 'Deditos de tilapia apanados con finas hierbas. Van directo del congelador a la freidora de aire, el horno o el aceite.',
          '[{"id":"1lb","label":"1 libra","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('camarones-apanados', 'Camarones apanados finas hierbas', 'camarones-apanados', 'apanados', 'Camarones apanados con finas hierbas, crocantes por fuera y jugosos por dentro. Se preparan sin descongelar.',
          '[{"id":"paquete","label":"Paquete","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('calamar-anillos-apanados', 'Anillos de calamar apanados', 'calamar-anillos-apanados', 'apanados', 'Anillos de calamar ya apanados para una picada en minutos. Se preparan sin descongelar.',
          '[{"id":"1lb","label":"1 libra","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('gyozas-cerdo', 'Gyozas de cerdo', 'gyozas-cerdo', 'gyozas', 'Empanaditas japonesas rellenas de cerdo. Doradas a la sartén y terminadas al vapor quedan perfectas.',
          '[{"id":"1lb","label":"1 libra","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('gyozas-camaron', 'Gyozas de camarón', 'gyozas-camaron', 'gyozas', 'Empanaditas japonesas rellenas de camarón. Se cocinan directo del congelador en pocos minutos.',
          '[{"id":"1lb","label":"1 libra","price":0}]'::jsonb, true, false)
  on conflict do nothing;
insert into public.products (id, name, slug, category_id, description, presentations, active, featured)
  values ('papas-francesas', 'Papas francesas precocidas', 'papas-francesas', 'acompanantes', 'Papas a la francesa precocidas y congeladas. Quedan crocantes en freidora de aire, horno o aceite.',
          '[{"id":"2-5kg","label":"2,5 kilos","price":0}]'::jsonb, true, false)
  on conflict do nothing;

commit;
