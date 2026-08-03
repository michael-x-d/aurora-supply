// Admin auth: a bearer token compared against ADMIN_TOKEN. A production shop
// would use signed sessions instead.
export function requireAdmin(request) {
  const token = process.env.ADMIN_TOKEN;
  const header = request.headers.get('authorization') || '';
  const provided = header.replace(/^Bearer\s+/i, '');
  return Boolean(token) && provided === token;
}
