import { readJson, writeJson } from './db.js';

// The Aurora Orders API (aurora-orders-api) is the system of record for orders.
const ORDERS_API_URL = process.env.ORDERS_API_URL || 'http://localhost:4000';

export async function getAllOrders() {
  return readJson('orders.json');
}

export async function getOrderById(id) {
  const orders = await readJson('orders.json');
  return orders.find((o) => o.id === id) || null;
}

// Sequential human-readable ids: AUR-1001, AUR-1002, ... Pure, so it's easy to test.
export function nextOrderId(existing) {
  const nums = existing
    .map((o) => parseInt(String(o.id).replace('AUR-', ''), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 1000;
  return `AUR-${max + 1}`;
}

export async function createOrder(order) {
  // Delegate to the Orders API so it assigns the canonical id and persists the
  // order — that's what the Orders API + MCP read, so every front-end order shows
  // up there. We mirror the result into the local store (the success + admin pages
  // read it) and fall back to a local id if the backend is unreachable, so
  // checkout never fails just because the Orders API is down.
  const orders = await readJson('orders.json');
  let record;
  try {
    const res = await fetch(`${ORDERS_API_URL}/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(order),
    });
    if (!res.ok) throw new Error(`orders-api returned ${res.status}`);
    const data = await res.json();
    record = data.order;
  } catch {
    record = {
      id: nextOrderId(orders),
      createdAt: new Date().toISOString(),
      status: 'paid',
      ...order,
    };
  }
  await writeJson('orders.json', [...orders, record]);
  return record;
}

// Order lifecycle: the valid states and the transitions allowed between them.
export const ORDER_STATES = ['paid', 'fulfilled', 'refunded', 'cancelled'];

const TRANSITIONS = {
  paid: ['fulfilled', 'cancelled', 'refunded'],
  fulfilled: ['refunded'],
  refunded: [],
  cancelled: [],
};

export function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}
