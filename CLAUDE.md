# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev                      # dev server on http://localhost:3000
npm run build                    # production build
npm run lint                     # next lint (eslint-config-next)
npm test                         # vitest run (one shot)
npm run test:watch               # vitest watch

npx vitest run tests/pricing.test.js          # single file
npx vitest run -t 'never drives stock negative'  # single test by name
```

There is no vitest config file — vitest runs on defaults, which means it globs
`**/*.test.js` **including the git worktrees under `.claude/worktrees/`**. A
stale worktree there will show up as extra (and possibly failing) suites in
`npm test` output that have nothing to do with your change. Check the file paths
in the failure before chasing it; scope to `npx vitest run tests/` to see only
this tree.

`npm run seed` is listed in `package.json` but `scripts/seed.js` does not exist —
the script fails. Don't rely on it to reset `data/`.

## Environment

`cp .env.example .env`. All values are dummy/test. `.env.example` documents
`PAYMENTS_API_KEY`, `SESSION_SECRET`, `ADMIN_TOKEN`, `TAX_RATE`,
`FREE_SHIPPING_THRESHOLD`. It omits `ORDERS_API_URL`, which the code also reads
(defaults to `http://localhost:4000`).

## Guardrail: `data/` and `.env` are off-limits to the agent

`.claude/settings.json` installs a `PreToolUse` hook on `Read|Grep|Bash` that
hard-blocks (exit 2) any command mentioning `.env` or a `data/` path. This is
deliberate — it's the workshop's demonstration of a pre-write hook. The app
itself reads and writes those files at runtime; you just can't.

Practical consequence: **infer the data shapes from the code, don't try to read
the JSON.** The shapes are:

- `data/products.json` — array of `{ id, slug, name, price, image, ... }`
- `data/inventory.json` — flat map of `{ [productId]: unitsInStock }`
- `data/orders.json` — array of `{ id: 'AUR-NNNN', createdAt, status, email, items[], subtotal, discount, tax, shipping, total }`

If a task genuinely needs to change seed data, say so and let the user do it.

## Architecture

Next.js 14 App Router, plain JavaScript (`.js`/`.jsx`, ESM, `"type": "module"`)
— no TypeScript, no Tailwind. Styling is one hand-written `app/globals.css` with
CSS custom properties and semantic class names (`.card`, `.btn`, `.stock-low`).
`@/*` maps to the repo root (`jsconfig.json`).

Three layers, and the layering is the point:

- **`lib/`** — all the logic worth testing. Pure functions where possible
  (`computeTotals`, `buildLines`, `nextOrderId`, `canTransition`,
  `validateComplaint`), so they run identically on the client (cart page) and
  the server (checkout route). Only `lib/db.js` touches disk.
- **`app/`** — pages are async Server Components that call `lib/` directly;
  `app/api/*/route.js` are the mutation endpoints. Every page and route that
  reads live data sets `export const dynamic = 'force-dynamic'`.
- **`components/`** — the three `'use client'` pieces: `CartProvider` (cart
  context, persisted to `localStorage` under `aurora.cart`), `Nav`, `AddToCart`.

### Split with `aurora-orders-api`

This repo is half a pair; the sibling `aurora-orders-api` (port 4000) is the
**system of record for orders and complaints**. This matters when reasoning
about writes:

- `lib/complaints.js` is a pure HTTP client — no local persistence at all. If
  the Orders API is down, complaints fail (admin page catches and shows a hint).
- `lib/orders.js` `createOrder` POSTs to the Orders API for the canonical id,
  then **mirrors the result into local `data/orders.json`** (which the success
  and admin pages read), and falls back to a locally-generated `AUR-NNNN` id if
  the backend is unreachable — so checkout never fails just because :4000 is
  down. That fallback means local and remote ids can diverge.
- `app/api/notifications/route.js` exists purely as a same-origin proxy to
  :4000, because the in-browser `/chat` page can't fetch cross-origin.

### Checkout flow (the one path to understand)

`app/checkout/page.jsx` POSTs `{ quantities, email, code }` →
`app/api/checkout/route.js`:

1. `buildLines(products, quantities)` prices the cart from the catalog — the
   client's prices are never trusted.
2. `summarize` → `computeTotals`: subtotal → discount → tax → shipping → total.
   Discount codes live in `DISCOUNTS` in `lib/pricing.js` (`AURORA10`,
   `WELCOME5`). Free shipping is evaluated on the *post-discount* subtotal.
3. `reserve(lines)` **before** charging, so an unfillable cart never becomes a
   paid order. Returns `{ ok: false, short }` → HTTP 409.
4. `createOrder(...)`.

`reserve()` in `lib/inventory.js` is the subtlest code in the repo: the
read-check-write spans awaits, so all reservations are funnelled through a
promise chain (`serialise`) to make check-and-decrement atomic, quantities are
summed per product first (a cart can list one product on several lines), and
stock is never written below zero. The concurrency tests in
`tests/inventory.test.js` pin this behaviour — keep them passing.

## Conventions

- **Errors:** `lib/` code throws `AuroraError` from `lib/errors.js` with a
  stable `code` (`NOT_FOUND`, `DUPLICATE`, `VALIDATION`, `FORBIDDEN`). Assert on
  `err.code`, never on message text.
- **Money:** dollars-as-floats rounded via `round2`. Integer cents would be
  sturdier; don't half-migrate it.
- **No `Math.random()`** in order or pricing paths — an eslint
  `no-restricted-syntax` rule warns on it, because it makes runs
  non-reproducible and the workshop evals flaky. Same for `console.log`
  (`no-console` allows only `warn`/`error`; `lib/log.js` is the sanctioned
  exception).
- **Public GET routes strip `email`** before responding (`app/api/orders`,
  `app/api/complaints`) — they're keyed by a reference the requester already
  holds. Listing *all* complaints is an admin-only concern served server-side by
  `app/admin/complaints`, deliberately not exposed on the public route.
- **Tests** mock at the boundary: `vi.mock('../lib/db.js', ...)` for disk,
  `vi.stubGlobal('fetch', ...)` for the Orders API. No test should touch the
  real `data/` files or the network.

## Known plants (do not "fix" without being asked)

This is a teaching sandbox and some flaws are intentional exercise material:

- `app/api/checkout/route.js:15` logs the whole request body **plus
  `PAYMENTS_API_KEY`** via `logEvent`.
- `requireAdmin` in `lib/auth.js` is defined but **never called** — `/admin/*`
  pages and `/api/admin/*` routes are unguarded despite what `.env.example`
  claims.
- `app/admin/page.jsx` re-reads and re-parses `products.json` once per order
  line item (`getProductById` inside a nested loop) — a classic N+1.

If you spot one of these while doing something else, mention it rather than
silently rewriting it.

## Style rules

Every rule here names the thing to do instead of the thing to avoid, and can be
checked mechanically — by a lint run, a `grep`, or by looking at a file path. If
you want to add a rule and can't say which command would catch a violation, it
isn't a rule yet; it's a preference, and it belongs in a code review comment.

- **Indent with 2 spaces. No tabs, anywhere, including in `.md` and `.json`.**
  Check: `grep -rIPn '\t' app lib components tests` returns nothing.
- **HTTP handlers live at `app/api/<segment>/route.js`** — one file per route
  segment, named after the URL path, nowhere else. A handler under
  `app/api/checkout/handlers.js` or `lib/routes/` is misplaced. Check:
  `find app/api -name '*.js' -not -name 'route.js'` returns nothing.
- **Export handlers as named async functions per verb** — `export async function
  GET(request)`, `POST`, `DELETE`. No `export default` in a `route.js`; Next.js
  ignores it and the route silently 405s. Check: `grep -rn 'export default'
  app/api` returns nothing.
- **Any page or route that reads live data sets `export const dynamic =
  'force-dynamic'`** at module top level, above the handler. Without it Next.js
  caches the build-time snapshot of `data/*.json` and the admin pages go stale.
  Check: every file under `app/api` that imports from `@/lib/db` or
  `@/lib/orders` contains that line.
- **Use named exports in `lib/` and `components/`.** `import { computeTotals }
  from '@/lib/pricing'`, not `import pricing from '@/lib/pricing'`. Two
  exceptions, both forced by the framework: `app/**/page.jsx` and
  `app/layout.jsx` must default-export their component. `components/Nav.jsx` and
  `components/AddToCart.jsx` still default-export — leave them until a task
  brings you into those files anyway, then convert and fix the imports.
- **Import across layers with the `@/` alias** (`@/lib/inventory`), not relative
  hops (`../../lib/inventory`). Within one directory, relative is fine
  (`./round2`). Tests are the exception — they use `../lib/...` so `vi.mock`
  paths line up. Check: `grep -rn "\.\./\.\./" app components` returns nothing.
- **Name files by what they are:** `lib/` and `app/api/` modules are lowercase
  single words (`pricing.js`, `inventory.js`); components are PascalCase
  (`CartProvider.jsx`); tests are `tests/<module>.test.js`, matching the `lib/`
  module they cover.
- **Throw `AuroraError` with a `code`, return a `NextResponse` with a status.**
  In `lib/`, `throw new AuroraError('VALIDATION', msg)`. In `route.js`, catch it
  and map `code` → status (`NOT_FOUND` → 404, `VALIDATION` → 400, `FORBIDDEN` →
  403). Never let a raw `Error` escape a route. Check: no `throw` in `app/api`
  outside a `catch`, and no `JSON.parse` without a surrounding `try`.
- **Run `npm run lint && npx vitest run tests/` before saying you're done.** Not
  "the tests should pass" — paste the failure if there is one. Scope vitest to
  `tests/` so stale `.claude/worktrees/` suites don't muddy the result.
