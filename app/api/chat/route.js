// Team chat — the Day-1 practical's message feed.
//
// The worker /goal POSTs a progress message after each finished feature; the
// monitor /loop (a second Claude session) GETs the feed, summarizes, and POSTs
// the summary back. In real life this is Slack; here it's one route so the
// workshop runs offline with zero extra servers.
//
//   POST   /api/chat              { from, text, type? }        → { ok, message }
//   GET    /api/chat[?since=<ms>][&type=progress|summary|log|chat] → { count, messages }
//   DELETE /api/chat              clear the feed (start the exercise over)
//
// Day 2 reuses the same feed as an audit log: the PostToolUse log hook POSTs
// { type: "log" } messages whenever the agent writes under lib/.
//
// The feed persists to workshop/.chat.json (gitignored) so a dev-server
// restart doesn't wipe your Day-1 evidence before the self-check reads it.

import fs from 'node:fs';
import path from 'node:path';

const STORE = path.join(process.cwd(), 'workshop', '.chat.json');

function load() {
  // globalThis keeps the feed across dev hot-reloads; the file survives restarts.
  if (!globalThis.__auroraChat) {
    try {
      globalThis.__auroraChat = JSON.parse(fs.readFileSync(STORE, 'utf8'));
    } catch {
      globalThis.__auroraChat = [];
    }
  }
  return globalThis.__auroraChat;
}

function save(messages) {
  globalThis.__auroraChat = messages;
  try {
    fs.writeFileSync(STORE, JSON.stringify(messages, null, 2));
  } catch {
    // read-only fs? keep going in-memory
  }
}

export async function GET(request) {
  const messages = load();
  const { searchParams } = new URL(request.url);
  const since = Number(searchParams.get('since')) || 0;
  const type = searchParams.get('type');
  const out = messages.filter((m) => m.ts > since && (!type || m.type === type));
  return Response.json({ count: out.length, messages: out });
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
  const messages = load();
  const message = {
    id: 'm_' + (messages.length + 1) + '_' + Date.now().toString(36),
    ts: Date.now(),
    from: typeof body.from === 'string' && body.from.trim() ? body.from.trim() : 'anon',
    type: ['progress', 'summary', 'log', 'chat'].includes(body.type) ? body.type : 'chat',
    text,
  };
  save([...messages, message]);
  return Response.json({ ok: true, message }, { status: 201 });
}

export async function DELETE() {
  save([]);
  return Response.json({ ok: true, cleared: true });
}
