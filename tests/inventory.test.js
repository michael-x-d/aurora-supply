import { describe, it, expect, beforeEach, vi } from 'vitest';

// lib/inventory.js persists through lib/db.js. Back that with an in-memory store
// so these tests never read or write the real inventory file.
let store = {};

vi.mock('../lib/db.js', () => ({
  readJson: async () => structuredClone(store),
  writeJson: async (_name, value) => {
    store = structuredClone(value);
  },
}));

const { reserve } = await import('../lib/inventory.js');

describe('reserve', () => {
  beforeEach(() => {
    store = { p_lamp: 5, p_mug: 2, p_bottle: 0 };
  });

  it('decrements every line when stock is sufficient', async () => {
    const result = await reserve([
      { productId: 'p_lamp', qty: 2 },
      { productId: 'p_mug', qty: 1 },
    ]);

    expect(result.ok).toBe(true);
    expect(store.p_lamp).toBe(3);
    expect(store.p_mug).toBe(1);
  });

  it('allows taking exactly the remaining stock, landing on zero', async () => {
    const result = await reserve([{ productId: 'p_mug', qty: 2 }]);

    expect(result.ok).toBe(true);
    expect(store.p_mug).toBe(0);
  });

  it('refuses the whole reservation when one line exceeds stock', async () => {
    const result = await reserve([
      { productId: 'p_lamp', qty: 1 },
      { productId: 'p_mug', qty: 99 },
    ]);

    expect(result.ok).toBe(false);
    expect(store).toEqual({ p_lamp: 5, p_mug: 2, p_bottle: 0 });
  });

  it('names the short lines with what was requested and available', async () => {
    const result = await reserve([{ productId: 'p_mug', qty: 99 }]);

    expect(result.short).toEqual([{ productId: 'p_mug', requested: 99, available: 2 }]);
  });

  it('treats an unknown product as zero stock and refuses', async () => {
    const result = await reserve([{ productId: 'p_ghost', qty: 1 }]);

    expect(result.ok).toBe(false);
    expect(result.short).toEqual([{ productId: 'p_ghost', requested: 1, available: 0 }]);
  });

  it('refuses to draw an out-of-stock item below zero', async () => {
    const result = await reserve([{ productId: 'p_bottle', qty: 1 }]);

    expect(result.ok).toBe(false);
    expect(store.p_bottle).toBe(0);
  });

  it('checks duplicate lines for one product against their combined quantity', async () => {
    store = { p_lamp: 1 };

    const result = await reserve([
      { productId: 'p_lamp', qty: 1 },
      { productId: 'p_lamp', qty: 1 },
    ]);

    expect(result.ok).toBe(false);
    expect(result.short).toEqual([{ productId: 'p_lamp', requested: 2, available: 1 }]);
    expect(store.p_lamp).toBe(1);
  });

  it('sums duplicate lines when the combined quantity does fit', async () => {
    const result = await reserve([
      { productId: 'p_lamp', qty: 2 },
      { productId: 'p_lamp', qty: 3 },
    ]);

    expect(result.ok).toBe(true);
    expect(store.p_lamp).toBe(0);
  });

  it('lets only one of two concurrent reservations take the last unit', async () => {
    store = { p_lamp: 1 };

    const results = await Promise.all([
      reserve([{ productId: 'p_lamp', qty: 1 }]),
      reserve([{ productId: 'p_lamp', qty: 1 }]),
    ]);

    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok)).toHaveLength(1);
    expect(store.p_lamp).toBe(0);
  });

  it('never drives stock negative under a burst of concurrent reservations', async () => {
    store = { p_lamp: 3 };

    const results = await Promise.all(
      Array.from({ length: 10 }, () => reserve([{ productId: 'p_lamp', qty: 1 }])),
    );

    expect(results.filter((r) => r.ok)).toHaveLength(3);
    expect(store.p_lamp).toBe(0);
  });

  it('succeeds without changing stock when there are no items', async () => {
    const result = await reserve([]);

    expect(result.ok).toBe(true);
    expect(store).toEqual({ p_lamp: 5, p_mug: 2, p_bottle: 0 });
  });
});
