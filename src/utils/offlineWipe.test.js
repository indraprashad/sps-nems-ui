import { describe, it, expect, beforeEach } from 'vitest';
import { getDb } from './offlineDbCore.js';
import { clearUserOfflineData, countUnsyncedWork } from './offlineWipe.js';
import { cacheResponse, getCachedResponse, pruneExpiredApiCache } from './offlineApiCache.js';

const seed = async () => {
  const db = await getDb();
  await Promise.all(['apiCache', 'datasetCache', 'pendingActions', 'kvStore'].map(s => db.clear(s)));
  await db.put('apiCache', { key: '/farms/f1/profile', data: { cid: '10908001234' }, timestamp: Date.now(), ttlMs: null });
  await db.put('datasetCache', { key: '/farms', records: [{ owner_name: 'A' }], fetchedAt: Date.now() });
  await db.add('pendingActions', { url: '/assessments', method: 'POST', data: { x: 1 }, timestamp: Date.now() });
  await db.put('kvStore', { key: 'bbas_draft_a1', value: { form: {} } });
  await db.put('kvStore', { key: 'bbas_device_id', value: 'dev-1' });
  return db;
};

beforeEach(() => {
  localStorage.setItem('token', JSON.stringify({ token: 't', refresh_token: 'r' }));
});

describe('clearUserOfflineData', () => {
  it('removes cached data, the offline queue and saved drafts on sign-out, keeping the device id', async () => {
    const db = await seed();
    expect(await countUnsyncedWork()).toBe(2);

    await clearUserOfflineData();

    expect(await db.count('apiCache')).toBe(0);
    expect(await db.count('datasetCache')).toBe(0);
    expect(await db.count('pendingActions')).toBe(0);
    expect(await db.getAllKeys('kvStore')).toEqual(['bbas_device_id']);
  });

  it('keeps unsynced work when the session simply expired', async () => {
    const db = await seed();

    await clearUserOfflineData({ keepUnsynced: true });

    expect(await db.count('apiCache')).toBe(0);
    expect(await db.count('datasetCache')).toBe(0);
    expect(await db.count('pendingActions')).toBe(1);
    expect(await db.get('kvStore', 'bbas_draft_a1')).toBeTruthy();
  });
});

describe('api cache lifecycle', () => {
  it('does not cache responses once signed out', async () => {
    const db = await seed();
    await db.clear('apiCache');
    localStorage.removeItem('token');

    await cacheResponse('/farms/f2', null, { cid: '1' });

    expect(await db.count('apiCache')).toBe(0);
  });

  it('deletes expired rows instead of just skipping them', async () => {
    const db = await seed();
    await db.put('apiCache', { key: '/notifications', data: [], timestamp: Date.now() - 60 * 60 * 1000, ttlMs: null });
    await db.put('apiCache', { key: '/dashboard/summary', data: {}, timestamp: Date.now() - 60 * 60 * 1000, ttlMs: null });

    expect(await getCachedResponse('/notifications', null)).toBeNull();
    expect(await db.get('apiCache', '/notifications')).toBeUndefined();

    await pruneExpiredApiCache();
    expect(await db.getAllKeys('apiCache')).toEqual(['/farms/f1/profile']);
  });
});
