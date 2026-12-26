-- Add Chocolate Dubai (dubai) and Menta granizada (menta) as purchasable flavors,
-- seed their stock rows for existing sizes, and retire menta from active voting.

insert into public.flavors (id, name, short_name, description, available, sort_order)
values
  (
    'dubai',
    'Chocolate Dubai',
    'DUBAI',
    'Chocolate intenso con crema de pistacho y kataifi crocante.',
    true,
    3
  ),
  (
    'menta',
    'Menta granizada',
    'MENTA',
    'Menta fresca con granizado de chocolate amargo.',
    true,
    4
  )
on conflict (id) do update
set
  name = excluded.name,
  short_name = excluded.short_name,
  description = excluded.description,
  available = excluded.available,
  sort_order = excluded.sort_order;

update public.flavors
set sort_order = 5
where id = 'frutilla';

insert into public.stock (flavor_id, size_id)
select f.id, s.id
from public.flavors f
cross join public.sizes s
where f.id in ('dubai', 'menta')
on conflict (flavor_id, size_id) do nothing;

update public.vote_candidates
set active = false
where id = 'menta';
