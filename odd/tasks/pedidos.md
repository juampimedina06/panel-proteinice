# Feature: PROTENICE order panel (`pedidos`)

- **Locator**: `odd/tasks/pedidos.md` | **Engram topic**: `odd/pedidos/tasks`
- **Branches**: `feat/orders-panel` (this repo), `feat/supabase-orders` (`../protenice-web-2`)
- **TDD**: off (no configured mode). Ordinary functional checks and automated tests apply.
- **Route**: delegated, one writer per task, never in parallel.

## Objective

Sellers receive and manage ice-cream orders live. The storefront persists each order in Supabase before confirming it. Today it only builds a WhatsApp link, so orders can be lost.

## Accepted decisions

- Stack: Vite, React, TypeScript, Tailwind, TanStack Query, Supabase. `core/` never imports from `presentation/`.
- Structural reference: `../../react-native/freelance/admin-web` (read-only). Do not copy its giant files, untyped mappings, or role check that passes when roles are missing.
- Work directly against the hosted Supabase project, without Docker. **Every remote change is shown to the user and approved first.**
- UI copy in Rioplatense Spanish, matching the storefront. Code, comments and docs in English.
- No online payment. No public sign-up. Secrets never enter chat, git or browser bundles.

## Database contract

Money is integer ARS. All tables live in `public` with RLS enabled and explicit grants.

| Table | Purpose |
|---|---|
| `staff` | `user_id` -> `auth.users`, `full_name`, `role` (`owner`, `seller`), `active` |
| `store_settings` | Single row: `orders_open`, `closed_message`, `opening_hours` |
| `flavors`, `sizes`, `combos` | Catalog, same ids as the storefront `src/config/catalogo.ts` |
| `stock`, `stock_movements` | Pots per flavor and size, `tracked` false by default, plus an append-only ledger |
| `customers` | Unique normalized phone, name, address, notes |
| `orders` | Sequential number, source, status, delivery mode, customer snapshot, notes, subtotal, nullable shipping cost, discount, total, payment status and method, unique idempotency key, IP hash |
| `order_items`, `order_item_pots` | Name and price snapshots; pots per flavor and size for production and stock |
| `order_events` | Append-only history with actor |
| `club_subscriptions`, `club_deliveries` | Protenice Club: 8 pots over 4 weekly deliveries |
| `vote_candidates`, `votes` | One current vote per voter hash |

Rules:

1. Status: `new -> preparing -> ready -> delivered`. `cancelled` is reachable from every non-final status. Final statuses do not change. One step back is allowed between `preparing`/`ready` and their previous status.
2. Totals are computed in the database from stored prices; client totals are ignored. Items use storefront cart keys: `h|<flavor>|<size>` and `c|<combo>|<chocolateCount>`.
3. Web orders and votes enter only through functions executable by `service_role`. `anon` can only read the public catalog and store settings.
4. The same idempotency key returns the original order. Web orders are rate limited by IP hash.
5. Orders are rejected when the store is closed (web only), an item is unavailable, or tracked stock is insufficient. Stock is taken on creation and restored once on cancellation, safely under concurrency.
6. Active staff read and operate orders. Only owners change prices, catalog, settings and staff. The last active owner cannot be removed. Inactive staff have no access.
7. Orders, items, events and ledger rows are never written directly by clients, only through functions.
8. `security definer` functions set an empty `search_path`, check the caller, and revoke the default `public` execute grant.

## Checklist

- [x] **T1** Database: migrations, permissions, functions, catalog seed, automated tests. Push needs user approval.
- [x] **T2** Essential panel: login, live orders, sound, detail, payment, manual order.
- [x] **T3** Storefront: persist before confirming, catalog and votes from Supabase, optional WhatsApp button.
- [x] **T4** Management: products, stock, production, customers, Club.
- [x] **T5** Closing: summary, settings, staff, full mobile check.

## Acceptance

- 1 Cookies & Cream 1/2 kg plus 2 Chocolate 1/4 kg totals 33840 with pickup and 45360 with delivery.
- A storefront order appears in the panel without reloading.
- A failed save never shows confirmation and never clears the cart.
- `anon` cannot read orders, customers, staff or votes.

## Progress

- Scaffold, Supabase CLI and project link ready. Hosted project verified empty: Postgres 17, one confirmed user, sign-up disabled.
- `SUPABASE_SECRET_KEY` set by the user in the storefront `.env` and verified (HTTP 200).
- T1 written in `40c5bdd` (delegated). `npm test`: 52/52, re-run by the parent. The dry run lists the 5 migrations. Real concurrency and hosted behavior are untested. Native review: medium, declined by the user for this candidate. Pushed to the hosted project with user approval; owner row "Proteinice" added (account shared by two people). Live check with the publishable key: catalog readable, all 11 private tables and staff functions denied, RLS on every table, `orders` in Realtime.
- Do not run `config push`: `supabase/config.jsonc` has sign-up enabled, unlike the hosted project.
- T2 done (delegated, `4dd375d`..`4d87a2d`). 79/79 tests, typecheck and build pass. Native review of the high-risk candidate: granted, one critical finding (toast link outside the router blanked the panel on the first web order) corrected and validated, approved and acknowledged. Reviewed boundary: `4d87a2d`.
- Signed-in screens, sound, printing and Realtime delivery still need a check by the user.
- T2 follow-up (done in `5c81922`..`37c79d9`): fixed the non-blocking findings (sound button mutes, internal note on ticket, offline mutations, request timeout, suspended audio, stale amount draft, swallowed errors, sign-out failure, history past the end).
- Panel follow-up reviewed (high, granted) and approved without required corrections. Reviewed boundary: `37c79d9`. Its non-blocking findings move to T4.
- T3 done in `../protenice-web-2` (`4a6dd0f`, `fc2147b`). 30/30 tests and typecheck pass; checked against a local fake Supabase and in headless Edge. The live catalog is served.
- T3 native review (high, granted): one critical finding (checkout stole focus while typing) corrected in `fc2147b`. Closure unavailable: gentle-ai 3.6.1 stopped with `captured_artifacts_unverifiable`, then its bound STATUS failed twice with `repository context is invalid`. The correction was never independently validated. Known upstream (#3961, #5419); nothing was posted because `gh` is not installed.
- Pending: a real end-to-end order by the user (no orders in the hosted database yet), and a production build of the storefront after `fc2147b` (its dev server is using `.next`).
- T4 done (delegated, `4c78d07`..`5ad4086`), no schema change. 129/129 tests, typecheck and build pass; the live API resolves every new embedded query (relationship check with the publishable key, no data read). Real saves from the new screens are untested. Native review: high, declined by the user for this candidate.
- T5 built (delegated, `3b84c44`..`fe8cf28`). 147/147 tests, typecheck and build pass. Native review (medium, granted): approved without required corrections. Reviewed boundary: `fe8cf28`. Migration `20261226085018_reports_and_staff_by_email.sql` awaits user approval; T5 stays open until it is applied and checked.
- Real end-to-end order confirmed by the user and in the database: two web orders with correct totals, and a status change saved from the panel.
- Follow-ups (non-blocking): staff edits have no concurrent-change check; assert combo revenue in `tests/sales-breakdown.test.js`.
- T5 migration applied with user approval. Live check: both functions denied to the public role, existing orders, customers and staff unchanged. The signed-in result of each function still needs a look by the user.
- Next: publishing (hosting, domain, environment variables, GitHub push), all pending user decisions. Nothing has been pushed.
- Flavors added: migration `20261226091500_add_dubai_and_menta_flavors.sql` applied with user approval and checked live (dubai and menta on sale with stock rows, menta out of the vote). 148/148 tests pass.
- Panel published to GitHub (`main`); storefront pushed on `feat/supabase-orders`, not merged.

## T6 - Visual redesign (requested by the user)

- [ ] **T6** Make every panel screen look less flat, pleasant and as easy as possible for non-technical sellers. Flavor images approved by the user. No behavior, data or schema change. Route: delegated direct (many screens). Checks: `npm test`, `npm run typecheck`, `npm run build`, renders of every screen at 390/768/1360px, measured contrast.
