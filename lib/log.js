// Tiny event logger. Serialises the payload it is handed, so callers are
// responsible for passing a view that is safe to write to logs.
export function logEvent(event, payload) {
  console.log(`[aurora] ${event} ${JSON.stringify(payload)}`);
}
