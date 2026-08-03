import Link from 'next/link';
import { getAllComplaints } from '@/lib/complaints';

export const dynamic = 'force-dynamic';

export default async function AdminComplaints() {
  let complaints = [];
  let error = null;
  try {
    complaints = await getAllComplaints();
  } catch (err) {
    // The Orders API (system of record) is unreachable — show a hint instead of
    // crashing the admin surface.
    error = err.message;
  }

  return (
    <>
      <p className="muted"><Link href="/admin">← Admin</Link></p>
      <h1>Customer complaints</h1>
      {error ? (
        <p style={{ color: 'var(--bad)' }}>Could not load complaints: {error}</p>
      ) : complaints.length === 0 ? (
        <p className="sub">No complaints filed yet.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Ref</th><th>Date</th><th>Name</th><th>Email</th><th>Order</th><th>Status</th><th>Complaint</th></tr>
          </thead>
          <tbody>
            {complaints.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}</td>
                <td>{c.name}</td>
                <td>{c.email}</td>
                <td>{c.orderId || '—'}</td>
                <td>{c.status}</td>
                <td>{c.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
