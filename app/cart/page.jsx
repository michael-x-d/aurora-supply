'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/components/CartProvider';
import { buildLines, summarize } from '@/lib/cart';

export default function CartPage() {
  const { quantities, setQty, ready } = useCart();
  const [products, setProducts] = useState([]);
  const [code, setCode] = useState('');

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []));
  }, []);

  if (!ready) return <p className="muted">Loading…</p>;

  const lines = buildLines(products, quantities);
  const totals = summarize(lines, { code: code.trim().toUpperCase() });

  if (lines.length === 0) {
    return (
      <>
        <h1>Your cart</h1>
        <p className="sub">Nothing here yet. <Link href="/">Back to the shop →</Link></p>
      </>
    );
  }

  return (
    <>
      <h1>Your cart</h1>
      <table>
        <thead>
          <tr><th>Item</th><th>Qty</th><th>Unit</th><th>Line</th></tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.productId}>
              <td>{l.name}</td>
              <td>
                <input
                  type="number"
                  min="0"
                  value={l.qty}
                  onChange={(e) => setQty(l.productId, parseInt(e.target.value, 10) || 0)}
                  style={{ width: 60 }}
                />
              </td>
              <td>${l.unitPrice.toFixed(2)}</td>
              <td>${l.lineTotal.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="field" style={{ maxWidth: 240, marginTop: 16 }}>
        <label className="muted">Promo code (try AURORA10)</label>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="CODE" />
      </div>

      <div className="totals">
        <div className="line"><span>Subtotal</span><span>${totals.subtotal.toFixed(2)}</span></div>
        {totals.discount > 0 && (
          <div className="line"><span>Discount</span><span>−${totals.discount.toFixed(2)}</span></div>
        )}
        <div className="line"><span>Tax</span><span>${totals.tax.toFixed(2)}</span></div>
        <div className="line"><span>Shipping</span><span>{totals.shipping === 0 ? 'Free' : `$${totals.shipping.toFixed(2)}`}</span></div>
        <div className="line grand"><span>Total</span><span>${totals.total.toFixed(2)}</span></div>
      </div>

      <div style={{ textAlign: 'right', marginTop: 16 }}>
        <Link className="btn primary" href={`/checkout?code=${encodeURIComponent(code.trim().toUpperCase())}`}>
          Checkout →
        </Link>
      </div>
    </>
  );
}
