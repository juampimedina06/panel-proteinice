-- Staff operations on orders, stock, Club and staff, plus read helpers.

-- Staff check plus row lock, shared by every order mutation.
create function public.lock_order(p_order_id uuid) returns public.orders
language plpgsql set search_path = '' as $$
declare
  v_order public.orders;
begin
  perform public.require_staff();
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'order_not_found';
  end if;
  return v_order;
end;
$$;

create function public.log_order_event(p_order_id uuid, p_type text, p_data jsonb) returns void
language sql set search_path = '' as $$
  insert into public.order_events (order_id, type, actor, data)
  values (p_order_id, p_type, auth.uid(), p_data);
$$;

-- Returns pots to stock. The ledger is the source of truth: never more than what the order
-- still holds, so nothing is restored twice or for stock that was untracked at creation.
-- With p_delivery_id null the whole order is restored, except delivered Club pots.
create function public.restore_stock(p_order_id uuid, p_delivery_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_row record;
  v_balance integer;
begin
  perform 1 from public.stock s
  where exists (select 1 from public.order_item_pots p
                where p.order_id = p_order_id and p.flavor_id = s.flavor_id and p.size_id = s.size_id)
  order by s.flavor_id, s.size_id
  for update;

  for v_row in
    with held as (
      select flavor_id, size_id, -sum(delta)::integer as pots
      from public.stock_movements where order_id = p_order_id
      group by flavor_id, size_id
    ),
    club as (
      select f.flavor_id, s.size_id, sum(f.pots)::integer as pots
      from public.club_subscriptions s
      join public.club_deliveries d on d.subscription_id = s.id
      cross join lateral (values ('choco', d.chocolate_pots), ('cookies', d.cookies_pots))
        as f (flavor_id, pots)
      where s.order_id = p_order_id
        and case when p_delivery_id is null then d.status = 'delivered' else d.id = p_delivery_id end
      group by f.flavor_id, s.size_id
    )
    select h.flavor_id, h.size_id,
           case when p_delivery_id is null then h.pots - coalesce(c.pots, 0)
                else least(h.pots, coalesce(c.pots, 0)) end as pots
    from held h
    left join club c on c.flavor_id = h.flavor_id and c.size_id = h.size_id
    order by h.flavor_id, h.size_id
  loop
    continue when v_row.pots <= 0;
    update public.stock set pots = pots + v_row.pots, updated_at = now()
    where flavor_id = v_row.flavor_id and size_id = v_row.size_id
    returning pots into v_balance;
    insert into public.stock_movements (flavor_id, size_id, delta, balance, reason, order_id, actor)
    values (v_row.flavor_id, v_row.size_id, v_row.pots, v_balance,
            case when p_delivery_id is null then 'order_cancelled' else 'club_delivery_cancelled' end,
            p_order_id, auth.uid());
  end loop;
end;
$$;

-- active while any delivery is pending; then completed if something was delivered.
create function public.refresh_club_status(p_order_id uuid) returns void
language sql set search_path = '' as $$
  update public.club_subscriptions s set status = case
    when exists (select 1 from public.club_deliveries d
                 where d.subscription_id = s.id and d.status = 'pending') then 'active'
    when exists (select 1 from public.club_deliveries d
                 where d.subscription_id = s.id and d.status = 'delivered') then 'completed'
    else 'cancelled' end
  where s.order_id = p_order_id;
$$;

create function public.set_order_status(p_order_id uuid, p_status text) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders := public.lock_order(p_order_id);
  v_from text := v_order.status;
begin
  if v_from = p_status then
    return v_order; -- repeated click
  end if;
  if p_status is null or (v_from, p_status) not in (
    ('new', 'preparing'), ('preparing', 'ready'), ('ready', 'delivered'),
    ('preparing', 'new'), ('ready', 'preparing'),
    ('new', 'cancelled'), ('preparing', 'cancelled'), ('ready', 'cancelled')
  ) then
    raise exception 'invalid_transition';
  end if;

  if p_status = 'cancelled' then
    perform public.restore_stock(p_order_id, null);
    update public.club_deliveries d set status = 'cancelled'
    from public.club_subscriptions s
    where d.subscription_id = s.id and s.order_id = p_order_id and d.status = 'pending';
    -- A cancelled order cancels its subscriptions, even if some pots were already delivered.
    update public.club_subscriptions set status = 'cancelled' where order_id = p_order_id;
  end if;

  update public.orders set status = p_status, updated_at = now()
  where id = p_order_id returning * into v_order;
  perform public.log_order_event(p_order_id, 'status', jsonb_build_object('from', v_from, 'to', p_status));
  return v_order;
end;
$$;

create function public.set_order_payment(
  p_order_id uuid, p_payment_status text, p_payment_method text default null
) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders := public.lock_order(p_order_id);
begin
  if p_payment_status is null or p_payment_status not in ('pending', 'paid')
     or p_payment_method not in ('cash', 'transfer', 'other') then
    raise exception 'invalid_payment';
  end if;
  update public.orders
  set payment_status = p_payment_status, payment_method = p_payment_method, updated_at = now()
  where id = p_order_id returning * into v_order;
  perform public.log_order_event(p_order_id, 'payment',
    jsonb_build_object('status', p_payment_status, 'method', p_payment_method));
  return v_order;
end;
$$;

create function public.set_order_shipping(p_order_id uuid, p_shipping_cost integer) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders := public.lock_order(p_order_id);
begin
  if v_order.status = 'cancelled' then raise exception 'order_cancelled'; end if;
  if v_order.delivery_mode <> 'd' then raise exception 'shipping_not_applicable'; end if;
  if p_shipping_cost not between 0 and 1000000 then raise exception 'invalid_shipping'; end if;
  update public.orders
  set shipping_cost = p_shipping_cost,
      total = greatest(0, subtotal + coalesce(p_shipping_cost, 0) - discount),
      updated_at = now()
  where id = p_order_id returning * into v_order;
  perform public.log_order_event(p_order_id, 'shipping', jsonb_build_object('cost', p_shipping_cost));
  return v_order;
end;
$$;

create function public.set_order_discount(p_order_id uuid, p_discount integer) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders := public.lock_order(p_order_id);
begin
  if v_order.status = 'cancelled' then raise exception 'order_cancelled'; end if;
  if p_discount is null or p_discount < 0
     or p_discount > v_order.subtotal + coalesce(v_order.shipping_cost, 0) then
    raise exception 'invalid_discount';
  end if;
  update public.orders
  set discount = p_discount,
      total = subtotal + coalesce(shipping_cost, 0) - p_discount,
      updated_at = now()
  where id = p_order_id returning * into v_order;
  perform public.log_order_event(p_order_id, 'discount', jsonb_build_object('discount', p_discount));
  return v_order;
end;
$$;

create function public.update_order_internal_note(p_order_id uuid, p_note text) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders := public.lock_order(p_order_id);
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if char_length(v_note) > 1000 then raise exception 'note_too_long'; end if;
  update public.orders set internal_note = v_note, updated_at = now()
  where id = p_order_id returning * into v_order;
  perform public.log_order_event(p_order_id, 'internal_note', '{}');
  return v_order;
end;
$$;

-- Adds p_delta pots and optionally switches tracking on or off.
create function public.adjust_stock(
  p_flavor_id text, p_size_id text, p_delta integer,
  p_tracked boolean default null, p_note text default null
) returns public.stock
language plpgsql security definer set search_path = '' as $$
declare
  v_stock public.stock;
begin
  perform public.require_staff();
  if p_delta is null or p_delta not between -100000 and 100000 then
    raise exception 'invalid_quantity';
  end if;
  if char_length(p_note) > 500 then raise exception 'note_too_long'; end if;
  select * into v_stock from public.stock
  where flavor_id = p_flavor_id and size_id = p_size_id for update;
  if not found then raise exception 'stock_not_found'; end if;
  if v_stock.pots + p_delta < 0 then raise exception 'insufficient_stock'; end if;

  update public.stock
  set pots = pots + p_delta, tracked = coalesce(p_tracked, tracked), updated_at = now()
  where flavor_id = p_flavor_id and size_id = p_size_id
  returning * into v_stock;
  if p_delta <> 0 then
    insert into public.stock_movements (flavor_id, size_id, delta, balance, reason, actor, note)
    values (p_flavor_id, p_size_id, p_delta, v_stock.pots, 'adjustment', auth.uid(), p_note);
  end if;
  return v_stock;
end;
$$;

-- Null arguments keep the current value. pending <-> delivered; pending -> cancelled (final).
create function public.update_club_delivery(
  p_delivery_id uuid, p_status text default null,
  p_scheduled_date date default null, p_note text default null
) returns public.club_deliveries
language plpgsql security definer set search_path = '' as $$
declare
  v_order_id uuid;
  v_order public.orders;
  v_delivery public.club_deliveries;
  v_status text;
begin
  perform public.require_staff();
  select s.order_id into v_order_id
  from public.club_deliveries d join public.club_subscriptions s on s.id = d.subscription_id
  where d.id = p_delivery_id;
  if not found then raise exception 'delivery_not_found'; end if;
  v_order := public.lock_order(v_order_id); -- order first, like cancellation
  if v_order.status = 'cancelled' then raise exception 'order_cancelled'; end if;

  select * into v_delivery from public.club_deliveries where id = p_delivery_id for update;
  v_status := coalesce(p_status, v_delivery.status);
  if v_delivery.status = 'cancelled' then
    if v_status = 'cancelled' and p_scheduled_date is null and p_note is null then
      return v_delivery;
    end if;
    raise exception 'delivery_cancelled';
  end if;
  if v_status not in ('pending', 'delivered', 'cancelled')
     or (v_delivery.status = 'delivered' and v_status = 'cancelled') then
    raise exception 'invalid_transition';
  end if;
  if char_length(p_note) > 500 then raise exception 'note_too_long'; end if;

  if v_status = 'cancelled' then
    perform public.restore_stock(v_order_id, p_delivery_id);
  end if;
  update public.club_deliveries set
    status = v_status,
    scheduled_date = coalesce(p_scheduled_date, scheduled_date),
    note = coalesce(p_note, note),
    delivered_at = case when v_status = 'delivered' then coalesce(delivered_at, now()) end
  where id = p_delivery_id returning * into v_delivery;
  perform public.refresh_club_status(v_order_id);
  perform public.log_order_event(v_order_id, 'club_delivery', jsonb_build_object(
    'delivery_id', p_delivery_id, 'sequence', v_delivery.sequence, 'status', v_status,
    'scheduled_date', v_delivery.scheduled_date));
  return v_delivery;
end;
$$;

-- Covers every path to the staff table, including cascades from auth.users.
create function public.protect_last_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'owner' and old.active
     and (tg_op = 'DELETE' or new.role <> 'owner' or not new.active) then
    perform pg_advisory_xact_lock(hashtextextended('staff_owners', 0));
    if not exists (select 1 from public.staff
                   where role = 'owner' and active and user_id <> old.user_id) then
      raise exception 'last_owner';
    end if;
  end if;
  return case tg_op when 'DELETE' then old else new end;
end;
$$;

create trigger staff_protect_last_owner before update or delete on public.staff
  for each row execute function public.protect_last_owner();

-- Adds an existing auth user as staff, or changes their role, active flag or name.
create function public.set_staff_member(
  p_user_id uuid, p_role text, p_active boolean, p_full_name text default null
) returns public.staff
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := nullif(btrim(coalesce(p_full_name, '')), '');
  v_staff public.staff;
begin
  -- Lock before checking the caller: a concurrent change may have just demoted them.
  perform pg_advisory_xact_lock(hashtextextended('staff_owners', 0));
  if not public.is_owner() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('owner', 'seller') or p_active is null then
    raise exception 'invalid_role';
  end if;
  if char_length(v_name) not between 2 and 80 then raise exception 'invalid_name'; end if;

  update public.staff
  set role = p_role, active = p_active, full_name = coalesce(v_name, full_name), updated_at = now()
  where user_id = p_user_id returning * into v_staff;
  if not found then
    if not exists (select 1 from auth.users where id = p_user_id) then
      raise exception 'user_not_found';
    end if;
    if v_name is null then raise exception 'invalid_name'; end if;
    insert into public.staff (user_id, full_name, role, active)
    values (p_user_id, v_name, p_role, p_active) returning * into v_staff;
  end if;
  return v_staff;
end;
$$;

-- Loose pots of new/preparing orders plus pending Club pots due up to p_club_until
-- (default: six days from today). Club deliveries follow their own status, not the order's.
create function public.production_pending(p_club_until date default null)
returns table (flavor_id text, size_id text, pots bigint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_until date := coalesce(p_club_until, (now() at time zone 'America/Argentina/Cordoba')::date + 6);
begin
  perform public.require_staff();
  return query
  select x.flavor_id, x.size_id, sum(x.pots)::bigint
  from (
    select p.flavor_id, p.size_id, p.pots
    from public.order_item_pots p
    join public.order_items i on i.id = p.order_item_id
    join public.orders o on o.id = p.order_id
    where o.status in ('new', 'preparing')
      and not (i.kind = 'c' and exists (
        select 1 from public.combos c where c.id = i.product_id and c.deliveries > 1))
    union all
    select f.flavor_id, s.size_id, f.pots
    from public.club_deliveries d
    join public.club_subscriptions s on s.id = d.subscription_id
    join public.orders o on o.id = s.order_id
    cross join lateral (values ('choco', d.chocolate_pots), ('cookies', d.cookies_pots))
      as f (flavor_id, pots)
    where d.status = 'pending' and d.scheduled_date <= v_until and o.status <> 'cancelled'
      and f.pots > 0
  ) x
  group by x.flavor_id, x.size_id
  order by x.flavor_id, x.size_id;
end;
$$;

-- Per Cordoba calendar day of order creation, both ends inclusive; cancelled excluded.
create function public.sales_summary(p_from date, p_to date)
returns table (day date, orders bigint, total bigint, paid_total bigint, pending_total bigint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.require_staff();
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'invalid_range';
  end if;
  return query
  select (o.created_at at time zone 'America/Argentina/Cordoba')::date,
         count(*),
         sum(o.total)::bigint,
         coalesce(sum(o.total) filter (where o.payment_status = 'paid'), 0)::bigint,
         coalesce(sum(o.total) filter (where o.payment_status = 'pending'), 0)::bigint
  from public.orders o
  where o.status <> 'cancelled'
    and o.created_at >= p_from::timestamp at time zone 'America/Argentina/Cordoba'
    and o.created_at < (p_to + 1)::timestamp at time zone 'America/Argentina/Cordoba'
  group by 1
  order by 1;
end;
$$;

create function public.vote_totals()
returns table (candidate_id text, name text, votes bigint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.require_staff();
  return query
  select c.id, c.name, count(v.voter_hash)
  from public.vote_candidates c
  left join public.votes v on v.candidate_id = c.id
  group by c.id, c.name, c.sort_order
  order by c.sort_order;
end;
$$;

revoke all on function
  public.lock_order(uuid), public.log_order_event(uuid, text, jsonb),
  public.restore_stock(uuid, uuid), public.refresh_club_status(uuid), public.protect_last_owner(),
  public.set_order_status(uuid, text), public.set_order_payment(uuid, text, text),
  public.set_order_shipping(uuid, integer), public.set_order_discount(uuid, integer),
  public.update_order_internal_note(uuid, text),
  public.adjust_stock(text, text, integer, boolean, text),
  public.update_club_delivery(uuid, text, date, text),
  public.set_staff_member(uuid, text, boolean, text),
  public.production_pending(date), public.sales_summary(date, date), public.vote_totals()
from public, anon, authenticated, service_role;

grant execute on function
  public.set_order_status(uuid, text), public.set_order_payment(uuid, text, text),
  public.set_order_shipping(uuid, integer), public.set_order_discount(uuid, integer),
  public.update_order_internal_note(uuid, text),
  public.adjust_stock(text, text, integer, boolean, text),
  public.update_club_delivery(uuid, text, date, text),
  public.set_staff_member(uuid, text, boolean, text),
  public.production_pending(date), public.sales_summary(date, date), public.vote_totals()
to authenticated;
