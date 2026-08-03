import { AuroraError } from './errors.js';

// The Aurora Orders API (aurora-orders-api) is the system of record for customer
// complaints, exactly as it is for orders. This module is the storefront's thin
// client over its /customer-complaints resource: the form submits through it, and
// the admin page reads through it. Keeping the disk-touching persistence in the
// Orders API means the storefront never writes to its own data/ for complaints.
const ORDERS_API_URL = process.env.ORDERS_API_URL || 'http://localhost:4000';

// Pure: validate a complaint payload from the storefront form. Mirrors the
// backend's validateComplaintInput so the UI can fail fast with the same rules.
export function validateComplaint(input) {
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const email = typeof input?.email === 'string' ? input.email.trim() : '';
  const text = typeof input?.text === 'string' ? input.text.trim() : '';
  if (!name) return { valid: false, error: 'name is required' };
  if (!email) return { valid: false, error: 'email is required' };
  if (!text) return { valid: false, error: 'text is required' };
  return { valid: true };
}

export async function getAllComplaints() {
  const res = await fetch(`${ORDERS_API_URL}/customer-complaints`, { cache: 'no-store' });
  if (!res.ok) {
    throw new AuroraError('NOT_FOUND', `orders-api returned ${res.status}`);
  }
  const data = await res.json();
  return data.complaints || [];
}

export async function getComplaintById(id) {
  const res = await fetch(
    `${ORDERS_API_URL}/customer-complaints/${encodeURIComponent(id)}`,
    { cache: 'no-store' },
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new AuroraError('NOT_FOUND', `orders-api returned ${res.status}`);
  }
  const data = await res.json();
  return data.complaint || null;
}

export async function createComplaint(input) {
  const res = await fetch(`${ORDERS_API_URL}/customer-complaints`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new AuroraError('VALIDATION', data.error || `orders-api returned ${res.status}`);
  }
  return data.complaint;
}
