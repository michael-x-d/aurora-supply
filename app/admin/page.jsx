import Link from 'next/link';
import { getAllOrders } from '@/lib/orders';
import { getInventory } from '@/lib/inventory';
import { getProductById } from '@/lib/products';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const [orders, inventory] = await Promise.all([getAllOrders(), getInventory()]);

  const revenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);

  // Tally units sold per product, resolving a display name for each line item.
  const unitsByProduct = {};
  for (const order of orders) {
    for (const item of order.items) {
      const product = await getProductById(item.productId);
      const name = product ? product.name : item.productId;
      unitsByProduct[name] = (unitsByProduct[name] || 0) + item.qty;
    }
  }
  const topSellers = Object.entries(unitsByProduct).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const lowStock = Object.entries(inventory).filter(([, n]) => n <= 5);

  return (
    <>
      <h1>Admin</h1>
      <p className="sub">Internal dashboard.</p>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="card">
          <div className="muted">Revenue (all time)</div>
          <div className="price" style={{ fontSize: 24 }}>${revenue.toFixed(2)}</div>
        </div>
        <div className="card">
          <div className="muted">Orders</div>
          <div className="price" style={{ fontSize: 24 }}>{orders.length}</div>
        </div>
        <div className="card">
          <div className="muted">Low / out of stock</div>
          <div className="price" style={{ fontSize: 24 }}>{lowStock.length}</div>
        </div>
      </div>

      <h2 style={{ marginTop: 28 }}>Top sellers</h2>
      <ul>
        {topSellers.map(([name, qty]) => (
          <li key={name}>{name} — {qty} sold</li>
        ))}
      </ul>

      <h2 style={{ marginTop: 20 }}>Low stock</h2>
      <ul>
        {lowStock.map(([id, n]) => (
          <li key={id} className={n === 0 ? 'stock-low' : ''}>{id}: {n}</li>
        ))}
      </ul>

      <p style={{ marginTop: 20 }}>
        <Link className="btn" href="/admin/orders">All orders →</Link>{' '}
        <Link className="btn" href="/admin/complaints">Complaints →</Link>
      </p>
    </>
  );
}
