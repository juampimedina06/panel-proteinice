-- Order creation and votes. Errors are raised with a stable code as the message.

-- Argentine phone numbers are reduced to the 10 digit national number (area + number):
-- drop non-digits, then "00", country code "54", trunk "0", mobile "9" and mobile "15".
-- Anything else is kept as its digits.
create function public.normalize_phone(p_phone text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  d text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  area integer;
begin
  if d like '00%' then d := substr(d, 3); end if;
  if d like '54%' and length(d) >= 12 then d := substr(d, 3); end if;
  -- National numbers start with 1, 2 or 3, so a leading trunk "0" or mobile "9" is a prefix.
  if length(d) >= 11 then
    d := regexp_replace(d, '^0?9?0?', '');
  elsif d like '0%' then
    d := substr(d, 2);
  end if;
  if length(d) = 12 then
    foreach area in array (case when d like '11%' then array[2] else array[3, 4] end) loop
      if substr(d, area + 1, 2) = '15' then
        return substr(d, 1, area) || substr(d, area + 3);
      end if;
    end loop;
  end if;
  return d;
end;
$$;

create function public.require_staff() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
end;
$$;

-- Shared by web and manual orders. Not executable by any API role.
-- Lock order everywhere: idempotency key, IP hash, customer row, stock rows (flavor, size).
create function public.create_order_internal(
  p_source text, p_idempotency_key text, p_ip_hash text, p_name text, p_phone text,
  p_delivery_mode text, p_items jsonb, p_address text, p_note text, p_internal_note text
) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := public.normalize_phone(p_phone);
  v_address text := nullif(btrim(coalesce(p_address, '')), '');
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_internal text := nullif(btrim(coalesce(p_internal_note, '')), '');
  v_today date := (now() at time zone 'America/Argentina/Cordoba')::date;
  v_order public.orders;
  v_customer uuid;
  v_item_id bigint;
  v_sub uuid;
  v_key text;
  v_raw jsonb;
  v_qty integer;
  v_units integer := 0;
  v_subtotal integer := 0;
  v_has_combo boolean := false;
  v_part text[];
  v_size public.sizes;
  v_flavor public.flavors;
  v_combo public.combos;
  v_choc integer;
  v_cookies integer;
  v_price integer;
  v_item_name text;
  v_detail text;
  v_row record;
begin
  if p_idempotency_key is null or char_length(p_idempotency_key) not between 8 and 100 then
    raise exception 'invalid_idempotency_key';
  end if;

  -- Serializes identical requests: the second one waits and then sees the first order.
  perform pg_advisory_xact_lock(hashtextextended('order_key:' || p_idempotency_key, 0));
  select * into v_order from public.orders where idempotency_key = p_idempotency_key;
  if found then
    return public.order_summary(v_order, true);
  end if;

  if p_source = 'web' then
    if p_ip_hash is null or char_length(p_ip_hash) not between 16 and 128 then
      raise exception 'invalid_ip_hash';
    end if;
    if not (select orders_open from public.store_settings) then
      raise exception 'store_closed';
    end if;
    perform pg_advisory_xact_lock(hashtextextended('order_ip:' || p_ip_hash, 0));
    if (select count(*) from public.orders
        where ip_hash = p_ip_hash and created_at > now() - interval '10 minutes') >= 5
       or (select count(*) from public.orders
           where ip_hash = p_ip_hash and created_at > now() - interval '24 hours') >= 20 then
      raise exception 'rate_limited';
    end if;
  end if;

  if char_length(v_name) not between 2 and 80 then
    raise exception 'invalid_name';
  end if;
  if char_length(p_phone) > 30
     or char_length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) < 8
     or char_length(v_phone) not between 8 and 15 then
    raise exception 'invalid_phone';
  end if;
  if p_delivery_mode is null or p_delivery_mode not in ('r', 'd') then
    raise exception 'invalid_delivery_mode';
  end if;
  if p_delivery_mode = 'r' then
    v_address := null;
  elsif v_address is null or char_length(v_address) not between 5 and 200 then
    raise exception 'invalid_address';
  end if;
  if char_length(v_note) > 500 or char_length(v_internal) > 1000 then
    raise exception 'note_too_long';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'object' then
    raise exception 'invalid_items';
  end if;
  if p_items = '{}'::jsonb then
    raise exception 'empty_order';
  end if;
  if (select count(*) from jsonb_object_keys(p_items)) > 200 then
    raise exception 'order_too_large';
  end if;

  -- Web orders never overwrite data staff already hold for a phone number.
  insert into public.customers as c (phone, name, address)
  values (v_phone, v_name, v_address)
  on conflict (phone) do update set
    name = case when p_source = 'manual' then excluded.name else c.name end,
    address = case when p_source = 'manual' then coalesce(excluded.address, c.address)
                   else coalesce(c.address, excluded.address) end,
    updated_at = now()
  returning c.id into v_customer;

  insert into public.orders (source, delivery_mode, customer_id, customer_name, customer_phone,
                             customer_address, customer_note, internal_note, idempotency_key, ip_hash)
  values (p_source, p_delivery_mode, v_customer, v_name, v_phone,
          v_address, v_note, v_internal, p_idempotency_key, p_ip_hash)
  returning * into v_order;

  for v_key, v_raw in select key, value from jsonb_each(p_items) order by key collate "C" loop
    if jsonb_typeof(v_raw) <> 'number' or v_raw::text !~ '^[1-9][0-9]?$' then
      raise exception 'invalid_quantity' using detail = v_key;
    end if;
    v_qty := v_raw::text::integer;
    if v_qty > 50 then
      raise exception 'invalid_quantity' using detail = v_key;
    end if;
    v_units := v_units + v_qty;
    v_part := string_to_array(v_key, '|');
    if cardinality(v_part) <> 3 or v_part[1] not in ('h', 'c') then
      raise exception 'invalid_item' using detail = v_key;
    end if;

    if v_part[1] = 'h' then
      select * into v_flavor from public.flavors where id = v_part[2];
      if not found then raise exception 'invalid_item' using detail = v_key; end if;
      select * into v_size from public.sizes where id = v_part[3];
      if not found then raise exception 'invalid_item' using detail = v_key; end if;
      if not v_flavor.available then
        raise exception 'item_unavailable' using detail = v_key;
      end if;
      v_price := case p_delivery_mode when 'r' then v_size.price_pickup else v_size.price_delivery end;
      v_item_name := v_flavor.name;
      v_detail := v_size.label;
    else
      select * into v_combo from public.combos where id = v_part[2];
      if not found or v_part[3] !~ '^(0|[1-9][0-9]?)$' then
        raise exception 'invalid_item' using detail = v_key;
      end if;
      -- Combos mix the two base flavors: <chocolate count> and the rest Cookies & Cream.
      v_choc := v_part[3]::integer;
      v_cookies := v_combo.pot_count - v_choc;
      if v_cookies < 0 or (not v_combo.allow_mix and v_choc <> v_combo.pot_count / 2) then
        raise exception 'invalid_combo_split' using detail = v_key;
      end if;
      if not v_combo.available
         or (v_choc > 0 and not (select available from public.flavors where id = 'choco'))
         or (v_cookies > 0 and not (select available from public.flavors where id = 'cookies')) then
        raise exception 'item_unavailable' using detail = v_key;
      end if;
      select * into v_size from public.sizes where id = v_combo.size_id;
      v_has_combo := true;
      v_price := v_combo.price;
      v_item_name := v_combo.name;
      v_detail := concat_ws(' y ',
        case when v_choc > 0 then v_choc || ' Chocolate' end,
        case when v_cookies > 0 then v_cookies || ' Cookies & Cream' end) || ', ' || v_size.label;
    end if;

    insert into public.order_items (order_id, cart_key, kind, product_id, name, detail,
                                    quantity, unit_price, line_total)
    values (v_order.id, v_key, v_part[1], v_part[2], v_item_name, v_detail,
            v_qty, v_price, v_price * v_qty)
    returning id into v_item_id;
    v_subtotal := v_subtotal + v_price * v_qty;

    if v_part[1] = 'h' then
      insert into public.order_item_pots values (v_item_id, v_order.id, v_flavor.id, v_size.id, v_qty);
    else
      insert into public.order_item_pots
      select v_item_id, v_order.id, f.id, v_size.id, f.pots * v_qty
      from (values ('choco', v_choc), ('cookies', v_cookies)) as f (id, pots)
      where f.pots > 0;

      if v_combo.deliveries > 1 then
        for unit in 1..v_qty loop
          insert into public.club_subscriptions (order_id, customer_id, size_id)
          values (v_order.id, v_customer, v_size.id)
          returning id into v_sub;
          -- Chocolate is spread as evenly as possible; dates are weekly from today.
          insert into public.club_deliveries
            (subscription_id, sequence, scheduled_date, chocolate_pots, cookies_pots)
          select v_sub, i, v_today + 7 * (i - 1), s.choc,
                 v_combo.pot_count / v_combo.deliveries - s.choc
          from generate_series(1, v_combo.deliveries) as i
          cross join lateral (
            select v_choc * i / v_combo.deliveries - v_choc * (i - 1) / v_combo.deliveries as choc
          ) as s;
        end loop;
      end if;
    end if;
  end loop;

  if v_units > 200 then
    raise exception 'order_too_large';
  end if;

  -- Stock: lock the needed rows in a fixed order, then take from the tracked ones.
  perform 1 from public.stock s
  where exists (select 1 from public.order_item_pots p
                where p.order_id = v_order.id and p.flavor_id = s.flavor_id and p.size_id = s.size_id)
  order by s.flavor_id, s.size_id
  for update;

  for v_row in
    select s.flavor_id, s.size_id, s.pots as available, sum(p.pots)::integer as wanted
    from public.order_item_pots p
    join public.stock s on s.flavor_id = p.flavor_id and s.size_id = p.size_id
    where p.order_id = v_order.id and s.tracked
    group by s.flavor_id, s.size_id, s.pots
    order by s.flavor_id, s.size_id
  loop
    if v_row.available < v_row.wanted then
      raise exception 'insufficient_stock' using detail = v_row.flavor_id || '|' || v_row.size_id;
    end if;
    update public.stock set pots = pots - v_row.wanted, updated_at = now()
    where flavor_id = v_row.flavor_id and size_id = v_row.size_id;
    insert into public.stock_movements (flavor_id, size_id, delta, balance, reason, order_id, actor)
    values (v_row.flavor_id, v_row.size_id, -v_row.wanted, v_row.available - v_row.wanted,
            'order', v_order.id, auth.uid());
  end loop;

  -- Delivery of combos is agreed later (null); unit delivery prices already include it.
  update public.orders set
    subtotal = v_subtotal,
    shipping_cost = case when p_delivery_mode = 'd' and v_has_combo then null else 0 end,
    total = v_subtotal
  where id = v_order.id
  returning * into v_order;

  insert into public.order_events (order_id, type, actor, data)
  values (v_order.id, 'created', auth.uid(), jsonb_build_object('source', p_source));

  return public.order_summary(v_order, false);
end;
$$;

create function public.order_summary(p_order public.orders, p_replayed boolean) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_order.id, 'number', p_order.number, 'status', p_order.status,
    'delivery_mode', p_order.delivery_mode, 'subtotal', p_order.subtotal,
    'shipping_cost', p_order.shipping_cost, 'discount', p_order.discount,
    'total', p_order.total, 'replayed', p_replayed);
$$;

create function public.create_web_order(
  p_idempotency_key text, p_ip_hash text, p_name text, p_phone text, p_delivery_mode text,
  p_items jsonb, p_address text default null, p_note text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  return public.create_order_internal('web', p_idempotency_key, p_ip_hash, p_name, p_phone,
                                      p_delivery_mode, p_items, p_address, p_note, null);
end;
$$;

create function public.create_manual_order(
  p_idempotency_key text, p_name text, p_phone text, p_delivery_mode text, p_items jsonb,
  p_address text default null, p_note text default null, p_internal_note text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_staff();
  return public.create_order_internal('manual', p_idempotency_key, null, p_name, p_phone,
                                      p_delivery_mode, p_items, p_address, p_note, p_internal_note);
end;
$$;

-- One current vote per voter hash.
create function public.cast_vote(p_voter_hash text, p_candidate_id text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_voter_hash is null or char_length(p_voter_hash) not between 16 and 128 then
    raise exception 'invalid_voter_hash';
  end if;
  if not exists (select 1 from public.vote_candidates where id = p_candidate_id and active) then
    raise exception 'invalid_candidate';
  end if;
  insert into public.votes (voter_hash, candidate_id) values (p_voter_hash, p_candidate_id)
  on conflict (voter_hash) do update set candidate_id = excluded.candidate_id, updated_at = now();
end;
$$;

revoke all on function
  public.normalize_phone(text), public.require_staff(), public.order_summary(public.orders, boolean),
  public.create_order_internal(text, text, text, text, text, text, jsonb, text, text, text),
  public.create_web_order(text, text, text, text, text, jsonb, text, text),
  public.create_manual_order(text, text, text, text, jsonb, text, text, text),
  public.cast_vote(text, text)
from public, anon, authenticated, service_role;

grant execute on function public.create_web_order(text, text, text, text, text, jsonb, text, text),
  public.cast_vote(text, text) to service_role;
grant execute on function public.create_manual_order(text, text, text, text, jsonb, text, text, text)
  to authenticated;
