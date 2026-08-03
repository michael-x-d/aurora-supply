import { NextResponse } from 'next/server';
import { getAllOrders } from '@/lib/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Returns the full order book.
export async function GET() {
  const orders = await getAllOrders();
  return NextResponse.json({ orders });
}
