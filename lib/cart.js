import { computeTotals } from './pricing.js';

// Build priced cart lines from a catalog + a { productId: qty } map. Pure, so it
// runs on the client (cart page) and the server (checkout) identically.
export function buildLines(products, quantities) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = [];
  for (const [productId, qty] of Object.entries(quantities)) {
    const product = byId.get(productId);
    if (!product || qty <= 0) continue;
    lines.push({
      productId,
      name: product.name,
      slug: product.slug,
      qty,
      unitPrice: product.price,
      lineTotal: Math.round(product.price * qty * 100) / 100,
    });
  }
  return lines;
}

export function summarize(lines, opts) {
  return computeTotals(lines, opts);
}
