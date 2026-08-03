'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCart } from '@/components/CartProvider';

function CheckoutInner() {
  const { quantities, clear, count } = useCart();
  const router = useRouter();
  const params = useSearchParams();
  const code = params.get('code') || '';
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ quantities, email, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed');
      clear();
      router.push(`/checkout/success?id=${encodeURIComponent(data.order.id)}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (count === 0) {
    return <p className="sub">Your cart is empty.</p>;
  }

  return (
    <>
      <h1>Checkout</h1>
      <p className="sub">{count} item{count === 1 ? '' : 's'}{code ? ` · code ${code}` : ''}</p>
      <form onSubmit={submit} className="callout" style={{ maxWidth: 420 }}>
        <div className="field">
          <label>Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        {error && <p style={{ color: 'var(--bad)' }}>{error}</p>}
        <button className="btn primary" disabled={busy}>
          {busy ? 'Placing…' : 'Place order'}
        </button>
      </form>
    </>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <CheckoutInner />
    </Suspense>
  );
}
