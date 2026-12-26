-- Sales breakdown for the summary screen, and adding an existing account as staff by email.
-- Additive only: two new functions, no table, data or existing function changes.

-- What sold in a range of Cordoba calendar days (by order creation, both ends inclusive,
-- cancelled excluded), with the same day boundaries as sales_summary. Aggregated here so the
-- panel never downloads the orders themselves.
create function public.sales_breakdown(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_result jsonb;
begin
  perform public.require_staff();
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'invalid_range';
  end if;

  with sold as (
    select o.id, o.delivery_mode, o.source, o.total
    from public.orders o
    where o.status <> 'cancelled'
      and o.created_at >= p_from::timestamp at time zone 'America/Argentina/Cordoba'
      and o.created_at < (p_to + 1)::timestamp at time zone 'America/Argentina/Cordoba'
  ),
  pots as (
    select p.flavor_id, p.size_id, p.pots
    from public.order_item_pots p join sold on sold.id = p.order_id
  )
  select jsonb_build_object(
    'delivery', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]')
      from (select delivery_mode as id, count(*) as orders, sum(total) as total
            from sold group by delivery_mode) x),
    'source', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]')
      from (select source as id, count(*) as orders, sum(total) as total
            from sold group by source) x),
    'flavors', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.pots desc, x.id), '[]')
      from (select f.id, f.name, sum(pots.pots) as pots
            from pots join public.flavors f on f.id = pots.flavor_id group by f.id) x),
    'sizes', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.pots desc, x.id), '[]')
      from (select s.id, s.label as name, sum(pots.pots) as pots
            from pots join public.sizes s on s.id = pots.size_id group by s.id) x),
    'combos', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.units desc, x.id), '[]')
      from (select c.id, c.name, sum(i.quantity) as units, sum(i.line_total) as total
            from public.order_items i
            join sold on sold.id = i.order_id
            join public.combos c on c.id = i.product_id
            where i.kind = 'c' group by c.id) x)
  ) into v_result;
  return v_result;
end;
$$;

-- Owners only: gives panel access to an account that already exists in Supabase Auth.
-- The caller is checked before any lookup, so nobody else can learn which emails are registered.
create function public.add_staff_by_email(p_email text, p_full_name text, p_role text default 'seller')
returns public.staff
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_name text := btrim(coalesce(p_full_name, ''));
  v_user_id uuid;
  v_staff public.staff;
begin
  -- Same lock as set_staff_member: a concurrent change may have just demoted the caller.
  perform pg_advisory_xact_lock(hashtextextended('staff_owners', 0));
  if not public.is_owner() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('owner', 'seller') then
    raise exception 'invalid_role';
  end if;
  if char_length(v_name) not between 2 and 80 then raise exception 'invalid_name'; end if;

  select u.id into v_user_id from auth.users u where lower(u.email) = v_email and v_email <> '';
  if v_user_id is null then raise exception 'user_not_found'; end if;

  insert into public.staff (user_id, full_name, role, active)
  values (v_user_id, v_name, p_role, true)
  on conflict (user_id) do nothing
  returning * into v_staff;
  if v_staff.user_id is null then raise exception 'already_staff'; end if;
  return v_staff;
end;
$$;

revoke all on function public.sales_breakdown(date, date), public.add_staff_by_email(text, text, text)
from public, anon, authenticated, service_role;

grant execute on function public.sales_breakdown(date, date), public.add_staff_by_email(text, text, text)
to authenticated;
