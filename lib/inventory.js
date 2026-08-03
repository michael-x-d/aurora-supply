import { readJson, writeJson } from './db.js';

export async function getInventory() {
  return readJson('inventory.json');
}

export async function stockFor(productId) {
  const inv = await readJson('inventory.json');
  return inv[productId] ?? 0;
}

// Inventory writes are serialised. A read-check-write spans two awaits, so
// without this two callers could both clear the check against the same snapshot
// and oversell the last unit.
let pending = Promise.resolve();

function serialise(work) {
  const result = pending.then(work, work);
  // Keep the chain usable however `work` settled — a rejection must not poison
  // every later reservation.
  pending = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

// A cart can list the same product on more than one line; stock has to be checked
// against the combined quantity, not each line on its own.
function quantitiesByProduct(items) {
  return items.reduce(
    (totals, it) => ({ ...totals, [it.productId]: (totals[it.productId] ?? 0) + it.qty }),
    {},
  );
}

// reserve: check every product against stock and, only if all of them fit, write
// the decremented inventory — as one atomic step. Returns `{ ok: true, inventory }`,
// or `{ ok: false, short }` naming the products that could not be filled. Stock is
// never written below zero.
export async function reserve(items) {
  return serialise(async () => {
    const inv = await readJson('inventory.json');
    const wanted = quantitiesByProduct(items);

    const short = Object.entries(wanted)
      .filter(([productId, qty]) => (inv[productId] ?? 0) < qty)
      .map(([productId, qty]) => ({
        productId,
        requested: qty,
        available: inv[productId] ?? 0,
      }));

    if (short.length > 0) return { ok: false, short };

    const next = { ...inv };
    for (const [productId, qty] of Object.entries(wanted)) {
      next[productId] = (next[productId] ?? 0) - qty;
    }

    await writeJson('inventory.json', next);
    return { ok: true, inventory: next };
  });
}
