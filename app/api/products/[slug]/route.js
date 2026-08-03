import { NextResponse } from 'next/server';
import { getProductBySlug } from '@/lib/products';
import { stockFor } from '@/lib/inventory';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  const product = await getProductBySlug(params.slug);
  if (!product) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const stock = await stockFor(product.id);
  return NextResponse.json({ product, stock });
}
