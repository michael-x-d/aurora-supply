# app/api — route rules

Extends the root `CLAUDE.md`. Applies to every `route.js` here.

## Shape

- One `route.js` per URL segment. Helpers go in `lib/`.
- One named async export per verb: `GET`, `POST`, `DELETE`.
- Never `export default`. Next.js ignores it and the route 405s.

## Errors

`lib/` throws `AuroraError` with a `code`. Catch it, map `code` → status. Never
let a raw `Error` escape a handler.

| `err.code` | status |
| --- | --- |
| `VALIDATION` | 400 |
| `FORBIDDEN` | 403 |
| `NOT_FOUND` | 404 |
| `DUPLICATE` | 409 |
| Orders API down | 502 |

Assert on `err.code`, never message text. Copy `complaints/route.js`.