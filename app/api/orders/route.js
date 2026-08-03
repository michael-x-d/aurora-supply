import { NextResponse } from 'next/server';
import { getOrderById } from '@/lib/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Public order lookup by id — used by the checkout success page. Returns only the
// fields a buyer should see (no email), keyed by an id they already hold.
export async function GET(request) {
  const id = new URL(request.url).searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }
  const order = await getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const { email, ...safe } = order;
  return NextResponse.json({ order: safe });
}
