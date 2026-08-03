'use client';
import { useState } from 'react';

export default function ComplaintsPage() {
  const [form, setForm] = useState({ name: '', email: '', orderId: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(null);

  function update(field) {
    return (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit your complaint');
      setSubmitted(data.complaint);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <>
        <h1>Thanks — we&rsquo;ve logged your complaint</h1>
        <p className="sub">
          Your reference is <strong>{submitted.id}</strong>. Keep it to follow up — our team
          will be in touch at {submitted.email}.
        </p>
        <p style={{ marginTop: 20 }}>
          <button
            className="btn"
            onClick={() => {
              setSubmitted(null);
              setForm({ name: '', email: '', orderId: '', text: '' });
            }}
          >
            File another
          </button>
        </p>
      </>
    );
  }

  return (
    <>
      <h1>Contact support</h1>
      <p className="sub">
        Something wrong with an order or a product? Tell us and we&rsquo;ll give you a
        reference number to track it.
      </p>
      <form onSubmit={submit} className="callout" style={{ maxWidth: 480 }}>
        <div className="field">
          <label htmlFor="name">Name</label>
          <input id="name" type="text" required value={form.name} onChange={update('name')} placeholder="Your name" />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" required value={form.email} onChange={update('email')} placeholder="you@example.com" />
        </div>
        <div className="field">
          <label htmlFor="orderId">Order number (optional)</label>
          <input id="orderId" type="text" value={form.orderId} onChange={update('orderId')} placeholder="AUR-1002" />
        </div>
        <div className="field">
          <label htmlFor="text">What happened?</label>
          <textarea id="text" required rows={5} value={form.text} onChange={update('text')} placeholder="Describe the problem…" />
        </div>
        {error && <p style={{ color: 'var(--bad)' }}>{error}</p>}
        <button className="btn primary" disabled={busy}>
          {busy ? 'Submitting…' : 'Submit complaint'}
        </button>
      </form>
    </>
  );
}
