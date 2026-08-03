import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { nextOrderId, canTransition, createOrder } from '../lib/orders.js';
import { readJson, writeJson } from '../lib/db.js';

// createOrder now talks to the Orders API and mirrors to the local store; mock
// both boundaries so these stay pure unit tests (no network, no filesystem).
vi.mock('../lib/db.js', () => ({
  readJson: vi.fn(),
  writeJson: vi.fn(),
}));

describe('nextOrderId', () => {
  it('increments the max existing id', () => {
    expect(nextOrderId([{ id: 'AUR-1001' }, { id: 'AUR-1004' }])).toBe('AUR-1005');
  });
  it('starts at 1001 when there are no orders', () => {
    expect(nextOrderId([])).toBe('AUR-1001');
  });
});

describe('canTransition (order lifecycle)', () => {
  it('allows paid → fulfilled', () => expect(canTransition('paid', 'fulfilled')).toBe(true));
  it('blocks fulfilled → paid', () => expect(canTransition('fulfilled', 'paid')).toBe(false));
  it('blocks any move out of a refunded order', () =>
    expect(canTransition('refunded', 'fulfilled')).toBe(false));
});

describe('createOrder (delegates to the Orders API)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    readJson.mockResolvedValue([]);
    writeJson.mockResolvedValue(undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the backend-assigned order and mirrors it locally', async () => {
    const backendOrder = {
      id: 'AUR-2001',
      createdAt: '2026-07-30T00:00:00.000Z',
      status: 'paid',
      total: 10,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => ({ order: backendOrder }) })),
    );

    const result = await createOrder({ email: 'a@b.co', items: [], total: 10 });

    expect(result).toEqual(backendOrder);
    expect(writeJson).toHaveBeenCalledWith('orders.json', [backendOrder]);
  });

  it('falls back to a local id + paid status when the backend is unreachable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('ECONNREFUSED');
      }),
    );

    const result = await createOrder({ email: 'a@b.co', items: [], total: 10 });

    expect(result.id).toMatch(/^AUR-\d+$/);
    expect(result.status).toBe('paid');
    expect(writeJson).toHaveBeenCalledTimes(1);
  });
});
