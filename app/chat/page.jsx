'use client';

// Slack-style viewer onto the aurora-orders-api notification sink (Day 1).
// Collapsible channel sidebar (burger toggle) → one channel at a time in the
// main pane → a composer at the bottom that POSTs into the active channel.
//
//   • #team-chat (channel=chat)   — the raw feed people/bots post to
//   • #digest    (channel=digest) — where the monitor /loop posts its rollups
//
// Talks to the same-origin proxy (/api/notifications) so it works without CORS.

import { useCallback, useEffect, useRef, useState } from 'react';

const POLL_MS = 4000;

const CHANNELS = [
  { id: 'chat', label: 'team-chat' },
  { id: 'digest', label: 'digest' },
];

function relativeTime(ts) {
  const secs = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (secs < 5) return 'just now';
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  return `${hrs}h ago`;
}

// Deterministic accent per author name, so the same person keeps one colour.
const AVATAR_COLORS = ['#2f6b4f', '#c2992e', '#a8402f', '#234f3b', '#9d7b1f', '#5c6a55'];
function parseMsg(m) {
  // Messages encode the author in the text as "name: message". Split it so the
  // author becomes the badge and the body reads clean (no repeated "name:").
  const match = /^([\w .@-]{1,24}):\s([\s\S]*)$/.exec(m.text || '');
  if (match) return { author: match[1].trim(), body: match[2] };
  return { author: m.target || 'anon', body: m.text || '' };
}
function colorFor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[h];
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function TeamFeedPage() {
  const [active, setActive] = useState('chat');
  const [messages, setMessages] = useState([]);
  const [online, setOnline] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sim, setSim] = useState({ running: false, sent: 0, total: 0 });
  const scrollRef = useRef(null);
  const timer = useRef(null);
  const simCancel = useRef(false);
  // Whether the transcript is pinned to the bottom. True until the user scrolls
  // up to read history — so polls/new messages don't yank them back down.
  const atBottom = useRef(true);

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }, []);

  const poll = useCallback(async (channel) => {
    try {
      const res = await fetch(`/api/notifications?channel=${channel}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.up === false) {
        setOnline(false);
        return;
      }
      setOnline(true);
      setMessages([...(data.notifications || [])].sort((a, b) => a.ts - b.ts)); // oldest→newest
    } catch {
      setOnline(false);
    }
  }, []);

  // Poll the active channel; reset the interval when the channel changes.
  useEffect(() => {
    atBottom.current = true; // a fresh channel starts pinned to the latest
    poll(active);
    timer.current = setInterval(() => poll(active), POLL_MS);
    return () => clearInterval(timer.current);
  }, [active, poll]);

  // Auto-scroll to the newest message — but only if the user is already at the
  // bottom, so scrolling up to read history isn't interrupted every poll.
  useEffect(() => {
    if (atBottom.current) scrollToBottom();
  }, [messages, scrollToBottom]);

  const send = useCallback(
    async (e) => {
      e.preventDefault();
      const text = draft.trim();
      if (!text || sending) return;
      setSending(true);
      try {
        await fetch('/api/notifications', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ channel: active, target: '#aurora-supply', text: `you: ${text}` }),
        });
        setDraft('');
        atBottom.current = true; // always jump to your own just-sent message
        await poll(active);
      } catch {
        setOnline(false);
      } finally {
        setSending(false);
      }
    },
    [draft, sending, active, poll],
  );

  // Play a scripted incident into the chat channel, one message every intervalMs,
  // so the monitor /loop has a live conversation to ingest. Click again to stop.
  const toggleSimulate = useCallback(async () => {
    if (sim.running) {
      simCancel.current = true;
      return;
    }
    let convo;
    try {
      const res = await fetch('/sim-incident.json', { cache: 'no-store' });
      convo = await res.json();
    } catch {
      setOnline(false);
      return;
    }
    const msgs = convo.messages || [];
    const gap = convo.intervalMs || 5000;
    const channel = convo.channel || 'chat';
    const target = convo.target || '#aurora-supply';

    simCancel.current = false;
    setActive(channel); // watch it land in the right channel
    setSim({ running: true, sent: 0, total: msgs.length });

    for (let i = 0; i < msgs.length; i += 1) {
      if (simCancel.current) break;
      try {
        await fetch('/api/notifications', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ channel, target, text: `${msgs[i].from}: ${msgs[i].text}` }),
        });
      } catch {
        setOnline(false);
      }
      setSim({ running: true, sent: i + 1, total: msgs.length });
      await poll(channel);
      if (i < msgs.length - 1 && !simCancel.current) await sleep(gap);
    }
    setSim({ running: false, sent: 0, total: 0 });
    simCancel.current = false;
  }, [sim.running, poll]);

  // Stop the simulation if the user navigates away mid-run.
  useEffect(() => () => { simCancel.current = true; }, []);

  const activeLabel = CHANNELS.find((c) => c.id === active)?.label ?? active;

  return (
    <div className={`sl${sidebarOpen ? '' : ' collapsed'}`}>
      {/* ── Sidebar ─────────────────────────────────────────── */}
      <aside className="sl-side">
        <div className="sl-workspace">
          <span className="sl-ws-name">Aurora Supply</span>
          <span className={`sl-presence${online ? '' : ' off'}`} title={online ? 'Orders API online' : 'Orders API offline'} />
        </div>
        <div className="sl-side-label">Channels</div>
        <nav className="sl-channels">
          {CHANNELS.map((c) => (
            <button
              key={c.id}
              className={`sl-channel${active === c.id ? ' active' : ''}`}
              onClick={() => setActive(c.id)}
              type="button"
            >
              <span className="sl-hash">#</span>
              {c.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* ── Main ────────────────────────────────────────────── */}
      <section className="sl-main">
        <header className="sl-head">
          <button
            className="sl-burger"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle channels"
            type="button"
          >
            <span /><span /><span />
          </button>
          <span className="sl-hash lg">#</span>
          <span className="sl-head-title">{activeLabel}</span>
          <span className="sl-head-meta">
            {online ? `${messages.length} message${messages.length === 1 ? '' : 's'}` : 'offline'}
          </span>
        </header>

        {!online ? (
          <div className="sl-offline">
            Can&apos;t reach the Orders API. Start it with{' '}
            <code>cd ../aurora-orders-api &amp;&amp; npm start</code> (expects{' '}
            <code>http://localhost:4000</code>).
          </div>
        ) : null}

        <div className="sl-scroll" ref={scrollRef} onScroll={onScroll}>
          {messages.length === 0 ? (
            <p className="sl-empty">
              {online
                ? `No messages in #${activeLabel} yet. Say something below 👇`
                : 'Waiting for the Orders API…'}
            </p>
          ) : (
            messages.map((m) => {
              const { author, body } = parseMsg(m);
              return (
                <article className="sl-msg" key={m.id}>
                  <span className="sl-avatar" style={{ background: colorFor(author) }}>
                    {author.charAt(0).toUpperCase()}
                  </span>
                  <div className="sl-msg-body">
                    <div className="sl-msg-meta">
                      <span className="sl-msg-author">{author}</span>
                      <span className="sl-msg-target">{m.target}</span>
                      <span className="sl-msg-time">{relativeTime(m.ts)}</span>
                    </div>
                    <p className="sl-msg-text">{body}</p>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* ── Composer ──────────────────────────────────────── */}
        <form className="sl-composer" onSubmit={send}>
          <input
            className="sl-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message #${activeLabel}`}
            disabled={!online || sending}
          />
          <button className="btn primary sl-send" type="submit" disabled={!online || sending || !draft.trim()}>
            {sending ? 'Sending…' : 'Send'}
          </button>
        </form>
      </section>

      {/* Floating "simulate" control — plays a scripted incident into the feed. */}
      <button
        className={`sl-sim${sim.running ? ' running' : ''}`}
        onClick={toggleSimulate}
        disabled={!online && !sim.running}
        type="button"
        title="Play a scripted incident into #team-chat"
      >
        {sim.running ? (
          <>
            <span className="sl-sim-dot" />
            Stop · {sim.sent}/{sim.total}
          </>
        ) : (
          <>▶ Simulate messages</>
        )}
      </button>
    </div>
  );
}
