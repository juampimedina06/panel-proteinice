-- Owner-only production costs and monthly expenses. Additive: two new tables and four functions.
-- Money is integer ARS. Owners read through RLS; every write goes through a function.

-- One ingredient or supply: what was paid for a purchase, and how much of it a 1/4 and a 1/2 pot use.
-- A null flavor_id applies to every flavor.
create table public.cost_items (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (char_length(name) between 2 and 80),
  flavor_id         text references public.flavors (id),
  purchase_price    integer not null check (purchase_price between 0 and 100000000),
  -- The upper bounds also reject NaN and Infinity, which sort above every number.
  purchase_quantity numeric not null check (purchase_quantity > 0 and purchase_quantity <= 1000000),
  unit              text not null check (unit in ('g', 'ml', 'u')),
  quantity_q        numeric not null check (quantity_q between 0 and 1000000),
  quantity_m        numeric not null check (quantity_m between 0 and 1000000),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (quantity_q > 0 or quantity_m > 0)
);

create table public.expenses (
  id          uuid primary key default gen_random_uuid(),
  spent_on    date not null,
  description text not null check (char_length(description) between 2 and 120),
  amount      integer not null check (amount between 1 and 1000000000),
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index cost_items_flavor_idx on public.cost_items (flavor_id);
create index expenses_spent_on_idx on public.expenses (spent_on);
create index expenses_created_by_idx on public.expenses (created_by);

alter table public.cost_items enable row level security;
alter table public.expenses enable row level security;
revoke all on table public.cost_items, public.expenses from public, anon, authenticated, service_role;
grant select on public.cost_items, public.expenses to authenticated;

create policy cost_items_owner_read on public.cost_items for select to authenticated
  using ((select public.is_owner()));
create policy expenses_owner_read on public.expenses for select to authenticated
  using ((select public.is_owner()));

-- Adds a cost line (null p_id) or replaces one.
create function public.save_cost_item(
  p_id uuid, p_name text, p_flavor_id text, p_purchase_price integer, p_purchase_quantity numeric,
  p_unit text, p_quantity_q numeric, p_quantity_m numeric
) returns public.cost_items
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_item public.cost_items;
begin
  if not public.is_owner() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if char_length(v_name) not between 2 and 80 then raise exception 'invalid_name'; end if;
  if p_purchase_price is null or p_purchase_price not between 0 and 100000000
     or p_purchase_quantity is null or p_purchase_quantity <= 0 or p_purchase_quantity > 1000000
     or p_unit is null or p_unit not in ('g', 'ml', 'u')
     or p_quantity_q is null or p_quantity_q not between 0 and 1000000
     or p_quantity_m is null or p_quantity_m not between 0 and 1000000
     or (p_quantity_q = 0 and p_quantity_m = 0)
     or (p_flavor_id is not null
         and not exists (select 1 from public.flavors where id = p_flavor_id)) then
    raise exception 'invalid_cost_item';
  end if;

  if p_id is null then
    insert into public.cost_items
      (name, flavor_id, purchase_price, purchase_quantity, unit, quantity_q, quantity_m)
    values (v_name, p_flavor_id, p_purchase_price, p_purchase_quantity, p_unit, p_quantity_q, p_quantity_m)
    returning * into v_item;
  else
    update public.cost_items set
      name = v_name, flavor_id = p_flavor_id, purchase_price = p_purchase_price,
      purchase_quantity = p_purchase_quantity, unit = p_unit,
      quantity_q = p_quantity_q, quantity_m = p_quantity_m, updated_at = now()
    where id = p_id returning * into v_item;
    if not found then raise exception 'cost_item_not_found'; end if;
  end if;
  return v_item;
end;
$$;

create function public.delete_cost_item(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  delete from public.cost_items where id = p_id;
  if not found then raise exception 'cost_item_not_found'; end if;
end;
$$;

-- Adds an expense (null p_id) or replaces one. created_by keeps who added it.
create function public.save_expense(
  p_id uuid, p_spent_on date, p_description text, p_amount integer
) returns public.expenses
language plpgsql security definer set search_path = '' as $$
declare
  v_description text := btrim(coalesce(p_description, ''));
  v_expense public.expenses;
begin
  if not public.is_owner() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_spent_on is null or p_spent_on not between date '2000-01-01' and date '2100-12-31'
     or char_length(v_description) not between 2 and 120
     or p_amount is null or p_amount not between 1 and 1000000000 then
    raise exception 'invalid_expense';
  end if;

  if p_id is null then
    insert into public.expenses (spent_on, description, amount, created_by)
    values (p_spent_on, v_description, p_amount, auth.uid())
    returning * into v_expense;
  else
    update public.expenses set
      spent_on = p_spent_on, description = v_description, amount = p_amount, updated_at = now()
    where id = p_id returning * into v_expense;
    if not found then raise exception 'expense_not_found'; end if;
  end if;
  return v_expense;
end;
$$;

create function public.delete_expense(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  delete from public.expenses where id = p_id;
  if not found then raise exception 'expense_not_found'; end if;
end;
$$;

revoke all on function
  public.save_cost_item(uuid, text, text, integer, numeric, text, numeric, numeric),
  public.delete_cost_item(uuid), public.save_expense(uuid, date, text, integer), public.delete_expense(uuid)
from public, anon, authenticated, service_role;

grant execute on function
  public.save_cost_item(uuid, text, text, integer, numeric, text, numeric, numeric),
  public.delete_cost_item(uuid), public.save_expense(uuid, date, text, integer), public.delete_expense(uuid)
to authenticated;
