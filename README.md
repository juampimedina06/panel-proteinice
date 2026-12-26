# PROTENICE order panel

Internal panel where sellers receive and manage ice cream orders live. UI copy is in Rioplatense Spanish.

React, TypeScript, Vite, Tailwind CSS, TanStack Query, react-router and Supabase.

## Setup

Requires Node 24 or newer (tests import TypeScript directly).

1. `npm install`
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
   Only the publishable key belongs here. Never put a secret key in this project.
3. `npm run dev` and open the printed URL.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Typecheck and production build into `dist/` |
| `npm run typecheck` | TypeScript only |
| `npm test` | Unit tests and database tests (PGlite applies the real migrations) |

A static host for `dist/` must serve `index.html` for unknown paths, because routes are client side.

## Structure

```
src/
  core/           Domain logic, no React. Never imports from presentation/.
    auth/         Sign-in, staff gate
    orders/       Models, queries, filters, dates, transitions, WhatsApp
    catalog/      Catalog, cart keys, total estimate
    products/     Catalog editing and price rules
    stock/        Stock reads, adjustments and the double-send guard
    production/   Pots to prepare
    club/         Club deliveries
    customers/    Customer search, history and edits
    manualOrder/  Form schema, idempotent submit
    notifications/ New-order detection, sound
    errors/       Database error codes to Spanish messages
  presentation/   One folder per feature, one hook per query
supabase/         Migrations (see docs/database.md before changing anything)
tests/
```

New sections are added in `src/presentation/layout/navigation.ts` and `src/presentation/app/router.tsx`. Screens other
than the live board are downloaded when first opened; if that fails (offline, or a new deploy removed the old files) the
screen offers to reload while the rest of the panel keeps working.

## Screens

- **Productos**: flavors, size prices and combos. Owners edit, sellers read. A price change shows old and new and asks to
  confirm. A save only applies if the value is still the one that was loaded. The storefront caches the catalog for about
  half a minute.
- **Stock**: free pots per flavor and size, batches, corrections with a reason, tracking on or off and the movement
  history. Changes are deltas: one travels at a time per pot, and if an answer is lost the pot stays locked until the
  value is read again.
- **Producción**: pots to prepare by flavor and size for a chosen Club horizon, next to the free tracked stock, with
  the orders and deliveries behind the numbers. Printable.
- **Clientes**: search by name or phone, edit name, address and private notes, see the full history and total bought
  (cancelled excluded), write on WhatsApp or start a manual order filled in for them.
- **Club**: deliveries this week, overdue, upcoming and done. Mark delivered or undo, reschedule, add notes, or
  cancel one (final; its pots return to stock). The order detail shows its deliveries too.

Only orders are live. Order changes refresh stock, production, Club and customers at once; what changes elsewhere
shows on window focus or within a minute.

On phones the bottom bar holds Pedidos, Nuevo and Historial; the other screens are under **Más**.

## Add a seller

There is no sign-up in the panel.

1. In the Supabase dashboard, open Authentication, add the user with email and password, and copy its user id.
2. Give it access from the SQL editor:

```sql
insert into public.staff (user_id, full_name, role, active)
values ('<auth user id>', 'Full name', 'seller', true);
```

To remove access, set `active = false` for that row. The panel then refuses that account.

## How alerts work

- A new web order rings, shows a notice and repeats every 30 seconds until someone opens it, silences it or moves it
  out of "new". Manual orders never ring.
- Browsers only play sound after a first click or key press on the page. Keep the tab open and the device awake.
  Tapping the sound button while it asks to be enabled only enables it.
- A manual order being written is kept for the browser tab session until it is saved, discarded or the session ends
  (sign-out, expiry or another user), so a retry after a connection problem does not create it twice. A failed attempt
  stays visible when you come back to the form. Requests give up after 12 seconds.
- Silencing is remembered per device. Signing out only ends the session on that device.
- If the live connection drops, the panel polls every 10 seconds and catches up on reconnect.
