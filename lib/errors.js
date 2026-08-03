// Aurora's one error type. Every error thrown by lib/ code carries a stable
// `code` so callers and tests can assert on it — never on message text, which
// is free to change. This is the class the Day-2 CLAUDE.md conventions point at.
//
//   throw new AuroraError('NOT_FOUND', `no product ${id}`);
//   expect(err.code).toBe('NOT_FOUND');   // ✓ stable
//   expect(err.message).toMatch(/no product/); // ✗ brittle — don't
//
// Suggested codes: 'NOT_FOUND', 'DUPLICATE', 'VALIDATION', 'FORBIDDEN'.
export class AuroraError extends Error {
  constructor(code, message) {
    super(message || code);
    this.name = 'AuroraError';
    this.code = code;
  }
}
