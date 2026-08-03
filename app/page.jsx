import Link from 'next/link';
import { getAllProducts } from '@/lib/products';
import { getInventory } from '@/lib/inventory';
import AddToCart from '@/components/AddToCart';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [products, inventory] = await Promise.all([getAllProducts(), getInventory()]);

  return (
    <>
      <h1>The shop</h1>
      <p className="sub">Small, well-made things for the trail and the desk.</p>

      {products.length === 0 ? (
        <p className="sub">No products available.</p>
      ) : (
        <div className="grid">
          {products.map((p) => {
            const stock = inventory[p.id] ?? 0;
            return (
              <div className="card" key={p.id}>
                <Link href={`/product/${p.slug}`} className="thumb">
                  <img src={p.image} alt={p.name} />
                </Link>
                <Link href={`/product/${p.slug}`} className="pname">
                  {p.name}
                </Link>
                <div className="price">${p.price.toFixed(2)}</div>
                {stock === 0 ? (
                  <div className="stock-low">Out of stock</div>
                ) : stock <= 5 ? (
                  <div className="stock-low">Only {stock} left</div>
                ) : (
                  <div className="stock-ok">In stock</div>
                )}
                <div className="spacer" />
                <AddToCart productId={p.id} disabled={stock === 0} />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
