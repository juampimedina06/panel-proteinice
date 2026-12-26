-- Catalog with the same ids and prices as the storefront src/config/catalogo.ts.

insert into public.store_settings (orders_open, closed_message, opening_hours)
values (true, 'Por ahora no estamos tomando pedidos.', '');

insert into public.flavors (id, name, short_name, description, available, sort_order) values
  ('choco', 'Chocolate', 'CHOCO', 'Cacao amargo intenso y textura cremosa.', true, 1),
  ('cookies', 'Cookies & Cream', 'COOKIES', 'Crema con galletitas trituradas.', true, 2),
  ('frutilla', 'Frutilla', 'FRUTILLA', 'Próximamente.', false, 3);

insert into public.sizes (id, label, protein_grams, price_pickup, price_delivery, sort_order) values
  ('q', '1/4 kg', 30, 9360, 12960, 1),
  ('m', '1/2 kg', 60, 15120, 19440, 2);

insert into public.combos (id, name, description, price, size_id, pot_count, allow_mix, deliveries, sort_order) values
  ('deg', 'Pack Degustación', '2 potes de 1/4 kg, uno de cada sabor.', 16800, 'q', 2, false, 1, 1),
  ('sem', 'Pack Semana Fit', '2 potes de 1/2 kg con los sabores que quieras.', 27200, 'm', 2, true, 1, 2),
  ('club', 'Protenice Club', '8 potes de 1/4 kg por mes, con entrega semanal.', 67400, 'q', 8, true, 4, 3);

insert into public.stock (flavor_id, size_id)
select f.id, s.id from public.flavors f cross join public.sizes s;

insert into public.vote_candidates (id, name, sort_order) values
  ('pistacho', 'Pistacho', 1),
  ('avellanas', 'Avellanas y cacao', 2),
  ('ddl', 'Dulce de leche', 3),
  ('menta', 'Menta granizada', 4);
