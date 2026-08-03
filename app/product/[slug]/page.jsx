import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProductBySlug } from '@/lib/products';
import { stockFor } from '@/lib/inventory';
import AddToCart from '@/components/AddToCart';

export const dynamic = 'force-dynamic';

export default async function ProductPage({ params }) {
  const product = await getProductBySlug(params.slug);
  if (!product) notFound();
  const stock = await stockFor(product.id);

  return (
    <>
      <p className="muted"><Link href="/">← Shop</Link></p>
      <div className="row" style={{ alignItems: 'flex-start', gap: 28, flexWrap: 'wrap' }}>
        <div className="thumb" style={{ width: 260 }}>
          <img src={product.image} alt={product.name} />
        </div>
        <div style={{ flex: 1, minWidth: 260 }}>
          <h1>{product.name}</h1>
          <div className="price" style={{ fontSize: 22 }}>${product.price.toFixed(2)}</div>
          <p className="muted">{product.description}</p>
          {stock === 0 ? (
            <div className="stock-low">Out of stock</div>
          ) : stock <= 5 ? (
            <div className="stock-low">Only {stock} left</div>
          ) : (
            <div className="stock-ok">In stock</div>
          )}
          <div style={{ marginTop: 16 }}>
            <AddToCart productId={product.id} disabled={stock === 0} />
          </div>
        </div>
      </div>
    </>
  );
}
