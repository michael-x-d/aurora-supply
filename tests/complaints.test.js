import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  validateComplaint,
  createComplaint,
  getAllComplaints,
  getComplaintById,
} from '../lib/complaints.js';

// The complaints lib delegates persistence to the Orders API (like lib/orders.js);
// stub fetch so these stay pure unit tests with no network.

describe('validateComplaint', () => {
  it('rejects a missing name', () => {
    expect(validateComplaint({ email: 'a@b.co', text: 'broken' }).valid).toBe(false);
  });
  it('rejects a missing email', () => {
    expect(validateComplaint({ name: 'Ada', text: 'broken' }).valid).toBe(false);
  });
  it('rejects blank complaint text', () => {
    expect(validateComplaint({ name: 'Ada', email: 'a@b.co', text: '   ' }).valid).toBe(false);
  });
  it('accepts a well-formed complaint', () => {
    expect(validateComplaint({ name: 'Ada', email: 'a@b.co', text: 'broken' }).valid).toBe(true);
  });
});

describe('createComplaint (delegates to the Orders API)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns the backend-assigned complaint', async () => {
    const backend = { id: 'COMP-1001', status: 'open', text: 'broken' };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => ({ complaint: backend }) })),
    );
    const result = await createComplaint({ name: 'Ada', email: 'a@b.co', text: 'broken' });
    expect(result).toEqual(backend);
  });

  it('throws when the backend rejects the payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 400, json: async () => ({ error: 'text is required' }) })),
    );
    await expect(createComplaint({ name: 'Ada', email: 'a@b.co' })).rejects.toThrow();
  });
});

describe('getAllComplaints', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns the list from the Orders API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => ({ complaints: [{ id: 'COMP-1001' }] }) })),
    );
    expect(await getAllComplaints()).toEqual([{ id: 'COMP-1001' }]);
  });
});

describe('getComplaintById', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns the complaint when found', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ complaint: { id: 'COMP-1001' } }) })),
    );
    expect(await getComplaintById('COMP-1001')).toEqual({ id: 'COMP-1001' });
  });

  it('returns null when the Orders API responds 404', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 404, json: async () => ({ error: 'Not found' }) })),
    );
    expect(await getComplaintById('COMP-9999')).toBeNull();
  });
});
