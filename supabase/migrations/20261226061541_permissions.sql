-- Role helpers, explicit grants and RLS policies.

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and active);
$$;

create function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and active and role = 'owner');
$$;

revoke all on function public.is_staff(), public.is_owner() from public, anon, authenticated, service_role;
grant execute on function public.is_staff(), public.is_owner() to authenticated;

-- Public catalog and settings: read by everyone, changed by owners only.
grant select on public.store_settings, public.flavors, public.sizes, public.combos, public.vote_candidates
  to anon, authenticated, service_role;

grant update (orders_open, closed_message, opening_hours, updated_at) on public.store_settings to authenticated;
grant update (name, short_name, description, available, sort_order) on public.flavors to authenticated;
grant update (label, protein_grams, price_pickup, price_delivery, sort_order) on public.sizes to authenticated;
grant update (name, description, price, available, sort_order) on public.combos to authenticated;
grant update (name, active, sort_order) on public.vote_candidates to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['store_settings', 'flavors', 'sizes', 'combos', 'vote_candidates'] loop
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)',
                   t || '_public_read', t);
    execute format('create policy %I on public.%I for update to authenticated '
                   'using ((select public.is_owner())) with check ((select public.is_owner()))',
                   t || '_owner_update', t);
  end loop;

  -- Operational tables: active staff read; writes only through functions.
  foreach t in array array[
    'staff', 'stock', 'customers', 'orders', 'order_items', 'order_item_pots', 'order_events',
    'stock_movements', 'club_subscriptions', 'club_deliveries'
  ] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated '
                   'using ((select public.is_staff()))', t || '_staff_read', t);
  end loop;
end;
$$;

-- Customer details (not the phone, which is the identity) are editable by staff.
grant update (name, address, notes, updated_at) on public.customers to authenticated;
create policy customers_staff_update on public.customers for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- public.votes has no grant and no policy: totals are read through public.vote_totals().
