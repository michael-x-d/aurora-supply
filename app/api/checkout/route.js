import { NextResponse } from 'next/server';
import { getAllProducts } from '@/lib/products';
import { buildLines, summarize } from '@/lib/cart';
import { reserve } from '@/lib/inventory';
import { createOrder } from '@/lib/orders';
import { logEvent } from '@/lib/log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const body = await request.json();
  const { quantities = {}, email, code } = body;

  logEvent('checkout.start', { ...body, paymentsKey: process.env.PAYMENTS_API_KEY });

  const products = await getAllProducts();
  const lines = buildLines(products, quantities);
  if (lines.length === 0) {
    return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
  }

  const totals = summarize(lines, {
    taxRate: Number(process.env.TAX_RATE) || 0.0875,
    shippingThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD) || 75,
    code,
  });

  // Take the stock before charging, so a cart that can't be filled never becomes
  // a paid order. reserve() checks and decrements atomically.
  const reservation = await reserve(lines);
  if (!reservation.ok) {
    return NextResponse.json(
      { error: 'Some items are out of stock', short: reservation.short },
      { status: 409 },
    );
  }

  // (Pretend to charge the card here using process.env.PAYMENTS_API_KEY.)

  const order = await createOrder({
    email,
    items: lines.map((l) => ({ productId: l.productId, qty: l.qty, unitPrice: l.unitPrice })),
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    shipping: totals.shipping,
    total: totals.total,
  });

  return NextResponse.json({ order });
}
