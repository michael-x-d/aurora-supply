import { NextResponse } from 'next/server';
import { validateComplaint, createComplaint, getComplaintById } from '@/lib/complaints';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// POST: file a complaint from the storefront form. Validates for a friendly 400,
// then delegates persistence (and id assignment) to the Orders API.
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'body must be JSON' }, { status: 400 });
  }

  const check = validateComplaint(body);
  if (!check.valid) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  try {
    const complaint = await createComplaint(body);
    return NextResponse.json({ complaint }, { status: 201 });
  } catch (err) {
    const status = err.code === 'VALIDATION' ? 400 : 502;
    return NextResponse.json({ error: err.message }, { status });
  }
}

// GET: public lookup of a single complaint by ?id= (the referrable reference).
// Mirrors app/api/orders — returns only the fields the filer should see (no
// email), keyed by a reference they already hold. Listing every complaint is an
// admin concern, served server-side by app/admin/complaints via lib/complaints,
// and is deliberately NOT exposed on this public route.
export async function GET(request) {
  const id = new URL(request.url).searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }
  try {
    const complaint = await getComplaintById(id);
    if (!complaint) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const { email, ...safe } = complaint;
    return NextResponse.json({ complaint: safe });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 });
  }
}
