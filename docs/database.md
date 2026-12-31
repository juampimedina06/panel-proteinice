# Database

Source of truth: `supabase/migrations/`. Tests: `npm test` (PGlite applies those files).
Money is integer ARS. All identifiers below are in schema `public`.

## Tables

| Table | Key columns |
|---|---|
| `staff` | `user_id`, `full_name`, `role` (`owner`, `seller`), `active` |
| `store_settings` | one row: `orders_open`, `closed_message`, `opening_hours`, `updated_at` |
| `flavors` | `id` (`choco`, `cookies`, `dubai`, `menta`, `frutilla`), `name`, `short_name`, `description`, `available`, `sort_order` |
| `sizes` | `id` (`q`, `m`), `label`, `protein_grams`, `price_pickup`, `price_delivery`, `sort_order` |
| `combos` | `id` (`deg`, `sem`, `club`), `name`, `description`, `price`, `size_id`, `pot_count`, `allow_mix`, `deliveries`, `available`, `sort_order` |
| `stock` | `flavor_id` + `size_id`, `pots`, `tracked` |
| `stock_movements` | `delta`, `balance`, `reason` (`order`, `order_cancelled`, `club_delivery_cancelled`, `adjustment`), `order_id`, `actor`, `note` |
| `customers` | `id`, `phone` (normalized, unique), `name`, `address`, `notes` |
| `orders` | `id`, `number`, `source` (`web`, `manual`), `status`, `delivery_mode` (`r` pickup, `d` delivery), `customer_id`, `customer_name`, `customer_phone`, `customer_address`, `customer_note`, `internal_note`, `subtotal`, `shipping_cost` (null: to be agreed), `discount`, `total`, `payment_status` (`pending`, `paid`), `payment_method` (`cash`, `transfer`, `other`, null), `idempotency_key`, `ip_hash`, timestamps |
| `order_items` | `cart_key`, `kind` (`h`, `c`), `product_id`, `name`, `detail`, `quantity`, `unit_price`, `line_total` |
| `order_item_pots` | `order_item_id`, `order_id`, `flavor_id`, `size_id`, `pots` (already multiplied by quantity) |
| `order_events` | `order_id`, `type` (`created`, `status`, `payment`, `shipping`, `discount`, `internal_note`, `club_delivery`), `actor` (null: web), `data`, `created_at` |
| `club_subscriptions` | `id`, `order_id`, `customer_id`, `size_id`, `status` (`active`, `completed`, `cancelled`) |
| `club_deliveries` | `id`, `subscription_id`, `sequence`, `scheduled_date`, `chocolate_pots`, `cookies_pots`, `status` (`pending`, `delivered`, `cancelled`), `delivered_at`, `note` |
| `vote_candidates` | `id`, `name`, `active`, `sort_order` |
| `votes` | `voter_hash`, `candidate_id` |
| `cost_items` | `id`, `name`, `flavor_id` (null: every flavor), `purchase_price`, `purchase_quantity`, `unit` (`g`, `ml`, `u`), `quantity_q`, `quantity_m` (used in a 1/4 and a 1/2 pot) |
| `expenses` | `id`, `spent_on`, `description`, `amount`, `created_by` |

`orders` is in the `supabase_realtime` publication; items are committed in the same transaction.

## Functions

Call them with `supabase.rpc(name, args)`; argument names are the parameter names.

### Server only (`service_role`)

```
create_web_order(p_idempotency_key text, p_ip_hash text, p_name text, p_phone text,
  p_delivery_mode text, p_items jsonb, p_address text = null, p_note text = null) -> jsonb
cast_vote(p_voter_hash text, p_candidate_id text) -> void
```

`p_items` is the storefront `CartMap`: `{"h|cookies|m": 1, "h|choco|q": 2, "c|sem|1": 1}`
(`h|<flavor>|<size>`, `c|<combo>|<chocolate count>`; the other combo pots are Cookies & Cream).

Order functions return `{id, number, status, delivery_mode, subtotal, shipping_cost, discount, total, replayed}`.

### Active staff (`authenticated`)

```
create_manual_order(p_idempotency_key text, p_name text, p_phone text, p_delivery_mode text,
  p_items jsonb, p_address text = null, p_note text = null, p_internal_note text = null) -> jsonb
set_order_status(p_order_id uuid, p_status text) -> orders
set_order_payment(p_order_id uuid, p_payment_status text, p_payment_method text = null) -> orders
set_order_shipping(p_order_id uuid, p_shipping_cost int) -> orders      -- pass null for "to be agreed"
set_order_discount(p_order_id uuid, p_discount int) -> orders
update_order_internal_note(p_order_id uuid, p_note text) -> orders      -- empty clears
adjust_stock(p_flavor_id text, p_size_id text, p_delta int, p_tracked boolean = null,
  p_note text = null) -> stock
update_club_delivery(p_delivery_id uuid, p_status text = null, p_scheduled_date date = null,
  p_note text = null) -> club_deliveries                                -- null keeps the value
production_pending(p_club_until date = null) -> rows (flavor_id, size_id, pots)
sales_summary(p_from date, p_to date) -> rows (day, orders, total, paid_total, pending_total)
vote_totals() -> rows (candidate_id, name, votes)
sales_breakdown(p_from date, p_to date) -> jsonb
  {delivery: [{id, orders, total}], source: [{id, orders, total}], flavors: [{id, name, pots}],
   sizes: [{id, name, pots}], combos: [{id, name, units, total}]}
is_staff() -> boolean
is_owner() -> boolean
```

### Active owners

```
set_staff_member(p_user_id uuid, p_role text, p_active boolean, p_full_name text = null) -> staff
add_staff_by_email(p_email text, p_full_name text, p_role text = 'seller') -> staff
save_cost_item(p_id uuid, p_name text, p_flavor_id text, p_purchase_price int, p_purchase_quantity numeric,
  p_unit text, p_quantity_q numeric, p_quantity_m numeric) -> cost_items
delete_cost_item(p_id uuid) -> void
save_expense(p_id uuid, p_spent_on date, p_description text, p_amount int) -> expenses
delete_expense(p_id uuid) -> void
```

The `save_*` functions insert when `p_id` is null and otherwise replace every value of that row.

Both need the auth user to exist already. `set_staff_member` takes its id and requires `p_full_name` when adding;
`add_staff_by_email` matches the email ignoring case and surrounding spaces, checks the caller before looking it up
(so it cannot be used to discover registered emails) and never changes someone who is already staff.

## Error codes

The code is the exact `error.message`. Item errors carry the cart key (or `flavor|size`) in `error.details`.

| Code | Meaning |
|---|---|
| `not_authorized` | Caller is not active staff / owner (SQLSTATE 42501) |
| `invalid_idempotency_key` | Not 8 to 100 characters |
| `invalid_ip_hash`, `invalid_voter_hash` | Not 16 to 128 characters |
| `store_closed`, `rate_limited` | Web orders only |
| `invalid_name` | Not 2 to 80 characters |
| `invalid_cost_item` | Unknown flavor or unit; price outside 0 to 100000000; purchase quantity not above 0 or over 1000000; used quantity outside 0 to 1000000, or both 0 |
| `invalid_expense` | Date missing or outside 2000 to 2100; description not 2 to 120 characters; amount outside 1 to 1000000000 |
| `cost_item_not_found`, `expense_not_found` | Unknown id |
| `invalid_phone` | Fewer than 8 digits, over 30 characters, or normalized length outside 8 to 15 |
| `invalid_delivery_mode` | Not `r` or `d` |
| `invalid_address` | Delivery without an address of 5 to 200 characters |
| `note_too_long` | Customer note 500, internal note 1000, stock or delivery note 500 |
| `invalid_items`, `empty_order`, `invalid_item` | Bad cart shape, empty cart, unknown key |
| `invalid_quantity` | Line not an integer 1 to 50; stock delta outside +-100000 |
| `order_too_large` | More than 200 units |
| `invalid_combo_split` | Chocolate count not allowed for the combo |
| `item_unavailable` | Flavor or combo unavailable |
| `insufficient_stock` | Tracked stock would go negative |
| `order_not_found`, `delivery_not_found`, `stock_not_found`, `user_not_found` | Unknown id |
| `invalid_transition` | Status change not allowed (orders and Club deliveries) |
| `order_cancelled`, `delivery_cancelled` | Record is cancelled |
| `invalid_payment`, `invalid_role` | Unknown value |
| `shipping_not_applicable` | Shipping on a pickup order |
| `invalid_shipping` | Outside 0 to 1000000 |
| `invalid_discount` | Negative, null, or above subtotal plus shipping |
| `invalid_range` | Missing date or `from` after `to` |
| `invalid_candidate` | Unknown or inactive vote candidate |
| `last_owner` | Would leave no active owner |
| `already_staff` | `add_staff_by_email` for an account that is already in `staff` |

## Permissions

| Object | `anon` | non-staff or inactive | seller | owner | `service_role` |
|---|---|---|---|---|---|
| `store_settings`, `flavors`, `sizes`, `combos`, `vote_candidates` | read | read | read | read, update | read |
| `customers` | - | - | read, update `name`, `address`, `notes` | same | - |
| `staff`, `stock`, `orders` and order tables, ledger, Club tables | - | - | read | read | - |
| `votes` | - | - | - (`vote_totals`) | - (`vote_totals`) | - (`cast_vote`) |
| `create_web_order`, `cast_vote` | - | - | - | - | execute |
| Staff functions | - | rejected | execute | execute | - |
| `set_staff_member`, `add_staff_by_email` | - | rejected | rejected | execute | - |
| `cost_items`, `expenses` | - | - | - | read | - |
| `save_cost_item`, `delete_cost_item`, `save_expense`, `delete_expense` | - | rejected | rejected | execute | - |

A read that RLS filters returns no rows; a filtered update affects no rows. The panel edits catalog and customer rows
with the loaded values as filters (compare and swap), and treats zero affected rows as a conflict or a permission error.
No API role inserts or deletes rows directly. New migrations must revoke default grants and
enable RLS on whatever they create.

## Rules

- **Costs**: owner only. A line costs `purchase_price / purchase_quantity * used quantity`; the panel computes
  it and rounds only the total. A used quantity of 0 means that size does not use the line. Monthly expenses
  are a separate record and are not spread into the pot cost.

- **Status**: `new -> preparing -> ready -> delivered`; one step back between `new`, `preparing`,
  `ready`; `cancelled` from any non-final status. Repeating the current status does nothing.
- **Totals**: `total = max(0, subtotal + shipping_cost - discount)`, null shipping counting as 0.
  Delivery prices of loose pots include delivery (shipping 0). A delivery order with any combo starts
  with null shipping. Shipping and discount can be edited until the order is cancelled.
- **Idempotency**: a repeated key returns the first order with `replayed: true`, whatever the new
  payload says, even if the store has closed since. Use a fresh UUID per checkout attempt.
  Identical concurrent requests are serialized with an advisory lock.
- **Rate limit**: per `ip_hash`, 5 web orders in 10 minutes and 20 in 24 hours. Rejected attempts
  do not count. Votes are not rate limited.
- **Phones**: digits only, without `00`, country `54`, trunk `0`, mobile `9` and mobile `15`
  (10 digit national number). WhatsApp link for a 10 digit value: `https://wa.me/549<phone>`.
  A local number starting with `15` and no area code is kept as typed.
- **Customers**: web orders never overwrite an existing name or address (they only fill an empty
  address). Manual orders update both. Each order keeps its own snapshot.
- **Stock**: only `tracked` rows are checked and taken, at creation. Cancellation returns what the
  ledger says the order still holds, so it happens once and ignores later `tracked` changes.
- **Club**: each unit creates one subscription with 4 deliveries of 2 pots, dated today and every
  7 days; chocolate is spread evenly. All 8 pots are reserved at creation.
  - Deliveries have their own status, independent of the order status: the order can be marked
    `delivered` while deliveries are pending.
  - `pending <-> delivered`; `pending -> cancelled` is final and returns those pots. It does not
    change the order total (use the discount).
  - Cancelling the order cancels its subscriptions and pending deliveries; pots of delivered ones
    stay out of stock.
- **Production**: loose and combo pots of `new`/`preparing` orders, plus pending Club deliveries due
  up to `p_club_until` (default today plus 6 days, overdue included) of non-cancelled orders.
- **Sales summary and breakdown**: by creation day in `America/Argentina/Cordoba`, inclusive, cancelled excluded.
  Flavor and size pots count loose and combo pots as ordered, including all Club pots.
