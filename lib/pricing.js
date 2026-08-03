// Money math for a cart. Prices are dollars-as-floats; integer cents would be the
// sturdier representation for money.

export const DISCOUNTS = {
  AURORA10: 0.1,
  WELCOME5: 0.05,
};

const FLAT_SHIPPING = 6.5;

function round2(n) {
  return Math.round(n * 100) / 100;
}

// computeTotals: subtotal → discount → tax → shipping → total.
export function computeTotals(items, opts = {}) {
  const taxRate = opts.taxRate ?? 0.0875;
  const shippingThreshold = opts.shippingThreshold ?? 75;
  const code = opts.code;

  const subtotal = round2(items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0));
  const rate = DISCOUNTS[code] || 0;
  const discount = round2(subtotal * rate);

  const tax = round2(subtotal * taxRate);
  const shipping = subtotal - discount >= shippingThreshold ? 0 : FLAT_SHIPPING;
  const total = round2(subtotal - discount + tax + shipping);

  return { subtotal, discount, tax, shipping, total };
}
