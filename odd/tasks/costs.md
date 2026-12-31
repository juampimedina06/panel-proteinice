# Feature: Costs (`costs`)

- **Locator**: `odd/tasks/costs.md` | **Engram topic**: `odd/costs/tasks`
- **Branch**: `feat/costs` (from `main` at `c73abfb`)
- **TDD**: off (no configured mode, see `odd/tasks/pedidos.md`). Runner for ordinary checks: `npm test`.
- **Delivery**: `single-pr`, two work-unit commits. Forecast: about 900 authored lines; database, UI and tests are one feature.

## Objective

The owners can work out what it costs to make one 1/4 kg and one 1/2 kg pot, and keep a record of each month's expenses.

## Accepted decisions

- New owner-only screen `/costos` ("Costos", group "Gestión") with two tabs: calculator and monthly expenses.
- Cost line: name, optional flavor (null: every flavor), purchase price (integer ARS), purchase quantity and unit
  (`g`, `ml`, `u`), quantity used in a 1/4 pot and in a 1/2 pot. Cost = price / purchase quantity * used quantity.
  A used quantity of 0 means that size does not use it. Round only the final total.
- The calculator picks a flavor, adds common lines plus that flavor's lines, and compares with the pickup price.
- Monthly expense: date, description, integer ARS amount. Browsed by month with a total.
- Monthly expenses are not spread into the pot cost: the user asked for a separate part.
- Clients write through `security definer` functions only, per `docs/database.md`.

## Constraints

- Uncommitted "Chats" work in the tree belongs to the user: never commit, revert or edit it.
- Applying the migration to the hosted project needs explicit user approval. No push.
- UI copy in Spanish matching the panel; code, comments and docs in English.

## Checklist

- [x] **C1** Migration, permissions, functions, database tests, `docs/database.md`. Route: delegated.
- [x] **C2** Core module, screen, navigation, tests, `docs/guia-de-uso.md`. Route: delegated (2+ non-trivial files).
- [x] **C3** Apply the migration to the hosted project. Approved by the user.

## Acceptance

- $10000 for 1000 g, using 100 g / 200 g, costs $1000 in a 1/4 pot and $2000 in a 1/2 pot.
- A line for one flavor does not change another flavor's cost.
- Expenses appear only in their month and the total matches.
- Sellers and `anon` can neither read nor write costs or expenses.
- `npm test`, `npm run typecheck` and `npm run build` pass.

## Progress

- C1 done in `4340e08`, C2 in `6958fb5` (delegated). `npm test` 163/163, typecheck and build pass, re-run by the parent.
- Rendered against a fake backend at 390 and 1360 px. Editing and deleting were not clicked through in a browser.
- Known limits: retrying an add after a lost answer can duplicate a row; simultaneous edits are last-write-wins.
- Native review (medium, granted) of `313ad06`: approved and acknowledged. Reviewed boundary: `313ad06`.
- Its one warning (editing during a save could add a row twice) fixed in `6a1d953`; 163/163, typecheck and build pass. No automated test covers it. Review not due: under budget.
- C3 done: `20261231120000_costs.sql` applied with user approval, the only pending migration. A signed-in save still needs a check by the user.
- Next: push and publish, pending user decision.
