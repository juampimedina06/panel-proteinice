# PROTENICE order panel

Internal panel where sellers receive and manage ice cream orders live. UI copy is in Rioplatense Spanish.
Daily use for sellers: [docs/guia-de-uso.md](docs/guia-de-uso.md) (Spanish).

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

## Deployment

Both apps deploy separately and share one Supabase project.

### Database

Migrations are applied by hand, never by a deploy. Review them with `npx supabase db push --dry-run`, then run
`npx supabase db push`. Do not run `config push`: the local configuration allows sign-up and the hosted project
must not. Until the newest migration is applied, the sales breakdown in **Resumen** and adding a seller show a
message saying so; everything else works.

### Panel (this repository)

A static site. On Vercel: framework Vite, build command `npm run build`, output `dist`, Node 24.

| Variable | Secret | Value |
|---|---|---|
| `VITE_SUPABASE_URL` | No | Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | No | Publishable key. It ships in the browser bundle |

Never give this project a secret or service key. The values are read at build time, so redeploy after changing them.

[`vercel.json`](vercel.json) serves `index.html` for deep links and sets the security headers (Content-Security-Policy,
no framing, `nosniff`, no referrer, no indexing). The policy allows connections to `*.supabase.co` only: a custom
Supabase domain or another external resource must be added there. Another host needs the same rewrite and headers.

The panel can be installed on a phone ("Add to home screen"). It has no offline mode.

### Storefront (`protenice-web-2`)

A Next.js app with server routes, so it needs a Node host. On Vercel use the Next.js preset, Node 22 or newer, and keep
"Automatically expose System Environment Variables" enabled (order rate limiting depends on it). The production domain
is `protenice.com.ar`. Its README has the details.

| Variable | Secret | Value |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | No | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No | Publishable key |
| `SUPABASE_SECRET_KEY` | **Yes** | Secret key, server only. Set it in the host's settings; never commit it or prefix it with `NEXT_PUBLIC_` |

## Screens

- **Resumen**: orders, sales, average ticket, collected and pending for today, 7 or 30 days, this month or a range, a
  daily chart with a table, best sellers, pickup against delivery, web against manual, and the flavor votes.
- **Configuración**: open or close web orders, the closed message and opening hours, sound and notifications of this
  device, vote candidates and, for owners, the staff. Owners edit, sellers read. A banner stays up while the web is
  closed. The storefront does not show the opening hours text yet.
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

There is no sign-up and the panel never creates accounts or handles other people's passwords.

1. In the Supabase dashboard, open Authentication > Users > Add user > Create new user. Enter the email and a password
   and keep "Auto Confirm User" checked.
2. In the panel, as an owner, open **Configuración > Vendedores > Sumar un vendedor** and enter the name, that email and
   the role.

Roles, deactivation and names are changed in the same list; the last active owner cannot be removed. Use one account per
person: changes show who made them and one person's access can be removed without affecting the others.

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
