import Link from 'next/link';
import { getAllOrders } from '@/lib/orders';

export const dynamic = 'force-dynamic';

export default async function AdminOrders() {
  const orders = await getAllOrders();

  return (
    <>
      <p className="muted"><Link href="/admin">← Admin</Link></p>
      <h1>All orders</h1>
      <table>
        <thead>
          <tr><th>Order</th><th>Date</th><th>Email</th><th>Status</th><th>Items</th><th>Total</th></tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>{o.id}</td>
              <td>{new Date(o.createdAt).toLocaleDateString()}</td>
              <td>{o.email}</td>
              <td>{o.status}</td>
              <td>{o.items.reduce((n, it) => n + it.qty, 0)}</td>
              <td>${(o.total || 0).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
