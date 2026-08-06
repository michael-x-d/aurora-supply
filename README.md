# Aurora Supply Co.

A small **Next.js (App Router)** commerce app used as the shared sandbox for a
**Claude Code workshop**. Storefront → cart → checkout → a minimal
admin, backed by JSON files under `data/`.


## How it fits with the orders API

This repo pairs with a sibling, **`aurora-orders-api`**:

```
├── aurora-supply/       
└── aurora-orders-api/   
```

## Run it

```bash
npm install
cp .env.example .env     # dummy secrets; safe to lose
npm run dev              # http://localhost:3000
```

Other scripts: `npm run lint`, `npm test`, `npm run build`, `npm run seed`
(reset `data/inventory.json` + `data/orders.json`).

## What's here

```
app/            routes — pages (Server Components) + api/*/route.js handlers
components/     client bits: cart context, nav, add-to-cart
lib/            the logic worth testing: pricing, cart, inventory, orders, ...
data/*.json     the seed "database" (protected from agent writes in the workshop)
tests/          vitest over lib/
```

## Resources
day1 - setup
Resuming previous sessions
`claude --resume`
Forking new sessions
`claude --resume <name> --fork-session`
Running claude in parallel
`claude --worktree <name>`

Creating a new session name and exploring parallel options
`/branch`
Starting a parallel subtask which doesn't affect current code
`/fork`
Starting a parallel subtask but the return result is important
`/subtask`
Background task with a definite end point
`/goal`
Background task which runs regularly
`/loop`

day3 - hooks and .claude
https://code.claude.com/docs/en/claude-directory
https://code.claude.com/docs/en/hooks


day4 - autonomous claude
claude.ai/code/routines
https://code.claude.com/docs/en/headless
https://code.claude.com/docs/en/cli-reference