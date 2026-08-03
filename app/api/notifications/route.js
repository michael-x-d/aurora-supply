// Same-origin proxy to the aurora-orders-api notification sink (:4000).
//
// The /chat viewer page runs in the browser on :3000 and the Orders API lives on
// :4000 — a direct browser fetch would be cross-origin (CORS). So the page talks
// to this same-origin route instead, and Next relays to :4000 server-side where
// CORS doesn't apply.
//
//   GET  /api/notifications?channel=chat|digest[&since=<ms>]
//        → { count, notifications } (or { ok:false, up:false } if :4000 is down)
//   POST /api/notifications  { channel, target, text }
//        → { ok, notification } (relays the Slack-style composer's message)
//
// The curl examples and the /loop still POST straight to :4000; this route just
// lets the in-browser chat box do the same thing.

const ORDERS_API = process.env.ORDERS_API_URL || 'http://localhost:4000';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const channel = searchParams.get('channel');
  const since = searchParams.get('since');

  const target = new URL(`${ORDERS_API}/notifications`);
  if (channel) target.searchParams.set('channel', channel);
  if (since) target.searchParams.set('since', since);

  try {
    const res = await fetch(target, { cache: 'no-store' });
    if (!res.ok) {
      return Response.json(
        { ok: false, up: true, error: `orders-api returned ${res.status}` },
        { status: 502 },
      );
    }
    const data = await res.json();
    return Response.json(data);
  } catch {
    // Orders API not running — tell the page so it can show a friendly hint.
    return Response.json(
      { ok: false, up: false, error: `cannot reach orders-api at ${ORDERS_API}`, count: 0, notifications: [] },
      { status: 503 },
    );
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'body must be JSON' }, { status: 400 });
  }
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) {
    return Response.json({ ok: false, error: 'a non-empty "text" is required' }, { status: 400 });
  }

  try {
    const res = await fetch(`${ORDERS_API}/notifications`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: body.channel, target: body.target, text }),
    });
    const data = await res.json();
    return Response.json(data, { status: res.status });
  } catch {
    return Response.json(
      { ok: false, up: false, error: `cannot reach orders-api at ${ORDERS_API}` },
      { status: 503 },
    );
  }
}
