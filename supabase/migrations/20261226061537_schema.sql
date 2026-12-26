-- Tables, indexes and Realtime publication. Money is integer ARS.
-- Grants and policies live in the permissions migration; every table is locked here already.

create table public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null check (char_length(full_name) between 2 and 80),
  role       text not null check (role in ('owner', 'seller')),
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.store_settings (
  id             boolean primary key default true check (id),
  orders_open    boolean not null default true,
  closed_message text not null default '' check (char_length(closed_message) <= 500),
  opening_hours  text not null default '' check (char_length(opening_hours) <= 500),
  updated_at     timestamptz not null default now()
);

create table public.flavors (
  id          text primary key,
  name        text not null,
  short_name  text not null,
  description text not null default '',
  available   boolean not null default true,
  sort_order  integer not null default 0
);

create table public.sizes (
  id             text primary key,
  label          text not null,
  protein_grams  integer not null check (protein_grams >= 0),
  price_pickup   integer not null check (price_pickup >= 0),
  price_delivery integer not null check (price_delivery >= 0),
  sort_order     integer not null default 0
);

create table public.combos (
  id          text primary key,
  name        text not null,
  description text not null default '',
  price       integer not null check (price >= 0),
  size_id     text not null references public.sizes (id),
  pot_count   integer not null check (pot_count > 0),
  allow_mix   boolean not null,
  -- Number of weekly deliveries. More than 1 creates a Club subscription.
  deliveries  integer not null default 1 check (deliveries > 0 and pot_count % deliveries = 0),
  available   boolean not null default true,
  sort_order  integer not null default 0
);

create table public.stock (
  flavor_id  text not null references public.flavors (id),
  size_id    text not null references public.sizes (id),
  pots       integer not null default 0 check (pots >= 0),
  tracked    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (flavor_id, size_id)
);

create table public.customers (
  id         uuid primary key default gen_random_uuid(),
  phone      text not null unique,
  name       text not null,
  address    text,
  notes      text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id               uuid primary key default gen_random_uuid(),
  number           bigint generated always as identity unique,
  source           text not null check (source in ('web', 'manual')),
  status           text not null default 'new'
                   check (status in ('new', 'preparing', 'ready', 'delivered', 'cancelled')),
  delivery_mode    text not null check (delivery_mode in ('r', 'd')),
  customer_id      uuid not null references public.customers (id),
  customer_name    text not null,
  customer_phone   text not null,
  customer_address text,
  customer_note    text,
  internal_note    text,
  subtotal         integer not null default 0 check (subtotal >= 0),
  shipping_cost    integer check (shipping_cost >= 0), -- null: to be agreed
  discount         integer not null default 0 check (discount >= 0),
  total            integer not null default 0 check (total >= 0),
  payment_status   text not null default 'pending' check (payment_status in ('pending', 'paid')),
  payment_method   text check (payment_method in ('cash', 'transfer', 'other')),
  idempotency_key  text not null unique,
  ip_hash          text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.order_items (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  cart_key   text not null,
  kind       text not null check (kind in ('h', 'c')),
  product_id text not null,
  name       text not null,
  detail     text not null,
  quantity   integer not null check (quantity between 1 and 50),
  unit_price integer not null check (unit_price >= 0),
  line_total integer not null check (line_total >= 0),
  unique (order_id, cart_key)
);

-- Total pots of each line (already multiplied by the line quantity).
create table public.order_item_pots (
  order_item_id bigint not null references public.order_items (id) on delete cascade,
  order_id      uuid not null references public.orders (id) on delete cascade,
  flavor_id     text not null references public.flavors (id),
  size_id       text not null references public.sizes (id),
  pots          integer not null check (pots > 0),
  primary key (order_item_id, flavor_id, size_id)
);

create table public.order_events (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  type       text not null,
  actor      uuid references auth.users (id) on delete set null, -- null: web
  data       jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.stock_movements (
  id         bigint generated always as identity primary key,
  flavor_id  text not null,
  size_id    text not null,
  delta      integer not null,
  balance    integer not null,
  reason     text not null
             check (reason in ('order', 'order_cancelled', 'club_delivery_cancelled', 'adjustment')),
  order_id   uuid references public.orders (id),
  actor      uuid references auth.users (id) on delete set null,
  note       text,
  created_at timestamptz not null default now(),
  foreign key (flavor_id, size_id) references public.stock (flavor_id, size_id)
);

create table public.club_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  customer_id uuid not null references public.customers (id),
  size_id     text not null references public.sizes (id),
  status      text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  created_at  timestamptz not null default now()
);

create table public.club_deliveries (
  id              uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.club_subscriptions (id) on delete cascade,
  sequence        integer not null check (sequence > 0),
  scheduled_date  date not null,
  chocolate_pots  integer not null check (chocolate_pots >= 0),
  cookies_pots    integer not null check (cookies_pots >= 0),
  status          text not null default 'pending' check (status in ('pending', 'delivered', 'cancelled')),
  delivered_at    timestamptz,
  note            text check (char_length(note) <= 500),
  unique (subscription_id, sequence)
);

create table public.vote_candidates (
  id         text primary key,
  name       text not null,
  active     boolean not null default true,
  sort_order integer not null default 0
);

create table public.votes (
  voter_hash   text primary key,
  candidate_id text not null references public.vote_candidates (id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Indexes, including every foreign key not already covered by a primary or unique key.
create index orders_status_created_idx on public.orders (status, created_at);
create index orders_created_idx on public.orders (created_at);
create index orders_customer_idx on public.orders (customer_id);
create index orders_ip_created_idx on public.orders (ip_hash, created_at) where ip_hash is not null;
create index order_item_pots_order_idx on public.order_item_pots (order_id);
create index order_item_pots_flavor_idx on public.order_item_pots (flavor_id, size_id);
create index order_item_pots_size_idx on public.order_item_pots (size_id);
create index order_events_order_idx on public.order_events (order_id, created_at);
create index order_events_actor_idx on public.order_events (actor);
create index stock_size_idx on public.stock (size_id);
create index stock_movements_stock_idx on public.stock_movements (flavor_id, size_id, created_at);
create index stock_movements_order_idx on public.stock_movements (order_id);
create index stock_movements_actor_idx on public.stock_movements (actor);
create index combos_size_idx on public.combos (size_id);
create index club_subscriptions_order_idx on public.club_subscriptions (order_id);
create index club_subscriptions_customer_idx on public.club_subscriptions (customer_id);
create index club_subscriptions_size_idx on public.club_subscriptions (size_id);
create index club_deliveries_pending_idx on public.club_deliveries (status, scheduled_date);
create index votes_candidate_idx on public.votes (candidate_id);

-- Lock everything in the same transaction that creates it: no default privileges, RLS on.
do $$
declare
  t text;
begin
  foreach t in array array[
    'staff', 'store_settings', 'flavors', 'sizes', 'combos', 'stock', 'customers', 'orders',
    'order_items', 'order_item_pots', 'order_events', 'stock_movements', 'club_subscriptions',
    'club_deliveries', 'vote_candidates', 'votes'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role', t);
  end loop;
end;
$$;

revoke all on all sequences in schema public from public, anon, authenticated, service_role;

do $$
begin
  if exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_catalog.pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
     ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end;
$$;
