import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockGet, mockRequest } = vi.hoisted(() => ({ mockGet: vi.fn(), mockRequest: vi.fn() }));

vi.mock('axios', () => ({
  default: { create: () => ({ get: mockGet, request: mockRequest, interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } }) },
}));
vi.mock('../utils/ApiUtils', () => ({ ApiUtils: { refreshSession: vi.fn() } }));

import { syncOfflineData } from './datasetSync.js';
import { getDb } from '../utils/offlineDbCore.js';
import { getDataset, getCachedResponse } from '../utils/offlineDb.js';

const page = (items) => ({ data: { data: { items, total: items.length } } });
const SERVER_TIME = '2026-11-26T00:00:00Z';

const syncFarmsBody = (items, extra = {}) => ({
  data: { data: { items, total: items.length, page: 1, limit: 500, dzongkhag_ids: ['d1'], removed_ids: [], server_time: SERVER_TIME, ...extra } },
});
const syncAddressBody = {
  data: { data: { server_time: SERVER_TIME, dzongkhags: [{ id: 'd1', name: 'Paro', code: 'P', gewogs: [{ id: 'g1', name: 'Doga', code: null, villages: [{ id: 'v1', name: 'V1' }] }] }] } },
};

const commonGet = (url) => {
  if (url === '/address/dzongkhags') return { data: { data: [{ id: 'd1' }] } };
  if (url.endsWith('/gewogs')) return { data: { data: [{ id: 'g1' }] } };
  if (url === '/assessments/a1') return { data: { data: { responses: [{ evidence: [{ url: '/e/1.jpg' }] }] } } };
  return { data: { data: [] } };
};

beforeEach(async () => {
  mockGet.mockReset();
  mockRequest.mockReset().mockImplementation(async ({ url }) => page(url === '/farms' ? [{ id: 'f1' }, { id: 'f2' }] : [{ id: 'a1' }]));
  const db = await getDb();
  await Promise.all(['kvStore', 'apiCache', 'datasetCache'].map(s => db.clear(s)));
  // Sync runs signed in; responses aren't cached without a session.
  localStorage.setItem('token', JSON.stringify({ token: 't', refresh_token: 'r' }));
});

describe('syncOfflineData', () => {
  it('downloads farms and locations through the /sync endpoints, caching embedded profiles', async () => {
    mockGet.mockImplementation(async (url) => {
      if (url === '/sync/farms') return syncFarmsBody([{ id: 'f1', profile: { owner_name: 'A' } }, { id: 'f2', profile: null }]);
      if (url === '/sync/address') return syncAddressBody;
      return commonGet(url);
    });
    const updates = [];

    const r = await syncOfflineData((p) => updates.push(p));

    // sync/farms + 2 farm details + sync/address + dzongkhag list
    // + 1 assessment list page + 1 detail + 1 photo + checklist + scoring config
    expect(updates.at(-1)).toEqual({ done: 10, total: 10 });
    updates.forEach(u => expect(u.done).toBeLessThanOrEqual(u.total));
    expect(r).toMatchObject({ farms: 2, dzongkhags: 1, gewogs: 1, villages: 1, failed: 0 });
    expect(mockGet).not.toHaveBeenCalledWith('/farms/f1/profile');
    expect((await getCachedResponse('/farms/f1/profile', null)).data).toEqual({ owner_name: 'A' });
    expect((await getCachedResponse('/address/gewogs/g1/villages', null)).data).toEqual([{ id: 'v1', name: 'V1' }]);
  });

  it('only asks for changes on the next run and drops removed farms', async () => {
    mockGet.mockImplementation(async (url) => {
      if (url === '/sync/farms') return syncFarmsBody([{ id: 'f1' }, { id: 'f2' }]);
      if (url === '/sync/address') return syncAddressBody;
      return commonGet(url);
    });
    await syncOfflineData();

    mockGet.mockClear();
    mockGet.mockImplementation(async (url) => {
      if (url === '/sync/farms') return syncFarmsBody([{ id: 'f3' }], { removed_ids: ['f2'] });
      if (url === '/sync/address') return syncAddressBody;
      return commonGet(url);
    });
    await syncOfflineData();

    const syncCall = mockGet.mock.calls.find(([url]) => url === '/sync/farms');
    expect(syncCall[1].params.updated_since).toBe(SERVER_TIME);
    expect((await getDataset('/farms')).map(f => f.id)).toEqual(['f3', 'f1']);
  });

  it('does not fall back to one request per record when /sync times out or fails with a 5xx', async () => {
    mockGet.mockImplementation(async (url) => {
      if (url === '/sync/farms') throw Object.assign(new Error('500'), { response: { status: 500 } });
      if (url === '/sync/address') throw Object.assign(new Error('timeout'), { code: 'ECONNABORTED' });
      return commonGet(url);
    });

    const r = await syncOfflineData();

    expect(mockRequest).not.toHaveBeenCalledWith(expect.objectContaining({ url: '/farms' }));
    expect(mockGet).not.toHaveBeenCalledWith('/address/dzongkhags/d1/gewogs');
    expect(r.failed).toBe(2);
  });

  it('falls back to the per-record endpoints when /sync is rejected', async () => {
    mockGet.mockImplementation(async (url) => {
      if (url.startsWith('/sync/')) throw Object.assign(new Error('400'), { response: { status: 400 } });
      return commonGet(url);
    });

    const r = await syncOfflineData();

    expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({ url: '/farms' }));
    expect(mockGet).toHaveBeenCalledWith('/farms/f1/profile');
    expect(r).toMatchObject({ farms: 2, dzongkhags: 1, failed: 0 });
  });
});
