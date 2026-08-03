import { describe, it, expect } from 'vitest';
import { buildLines } from '../lib/cart.js';

const products = [
  { id: 'a', slug: 'a', name: 'A', price: 10 },
  { id: 'b', slug: 'b', name: 'B', price: 2.5 },
];

describe('buildLines', () => {
  it('prices lines and skips zero-qty and unknown ids', () => {
    const lines = buildLines(products, { a: 2, b: 0, zzz: 5 });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ productId: 'a', qty: 2, unitPrice: 10, lineTotal: 20 });
  });
});
