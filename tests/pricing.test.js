import { describe, it, expect } from 'vitest';
import { computeTotals } from '../lib/pricing.js';

// Covers the no-promo path: tax, the free-shipping threshold, and flat shipping.
describe('computeTotals', () => {
  it('sums a cart with tax and free shipping over the threshold', () => {
    const items = [
      { unitPrice: 49.99, qty: 1 },
      { unitPrice: 12.99, qty: 2 },
    ];
    const t = computeTotals(items, { taxRate: 0.0875, shippingThreshold: 75 });
    expect(t.subtotal).toBe(75.97);
    expect(t.tax).toBe(6.65);
    expect(t.shipping).toBe(0);
    expect(t.total).toBe(82.62);
  });

  it('charges flat shipping under the threshold', () => {
    const items = [{ unitPrice: 19, qty: 1 }];
    const t = computeTotals(items, { taxRate: 0.0875, shippingThreshold: 75 });
    expect(t.shipping).toBe(6.5);
  });
});
