'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

function SuccessInner() {
  const id = useSearchParams().get('id');
  const [order, setOrder] = useState(null);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/orders?id=${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d) => setOrder(d.order || null));
  }, [id]);

  return (
    <>
      <h1>Order placed ✓</h1>
      <p className="sub">Thanks! Your order id is <b>{id}</b>.</p>
      {order && (
        <div className="totals callout">
          <div className="line"><span>Subtotal</span><span>${order.subtotal.toFixed(2)}</span></div>
          {order.discount > 0 && (
            <div className="line"><span>Discount</span><span>−${order.discount.toFixed(2)}</span></div>
          )}
          <div className="line"><span>Tax</span><span>${order.tax.toFixed(2)}</span></div>
          <div className="line"><span>Shipping</span><span>{order.shipping === 0 ? 'Free' : `$${order.shipping.toFixed(2)}`}</span></div>
          <div className="line grand"><span>Total</span><span>${order.total.toFixed(2)}</span></div>
        </div>
      )}
      <p style={{ marginTop: 20 }}><Link className="btn" href="/">Back to the shop</Link></p>
    </>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <SuccessInner />
    </Suspense>
  );
}
