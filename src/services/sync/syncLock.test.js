import { describe, it, expect, beforeEach } from 'vitest';
import { withSyncLock } from './syncLock.js';
import { getDb } from '../../utils/offlineDbCore.js';

// jsdom has no navigator.locks, so these exercise the IndexedDB lease fallback.
beforeEach(async () => {
  await (await getDb()).clear('kvStore');
});

describe('withSyncLock (IndexedDB lease)', () => {
  it('lets only one of two overlapping callers run', async () => {
    let release;
    const first = withSyncLock('t', () => new Promise(r => { release = () => r('first'); }));
    await new Promise(r => setTimeout(r, 10));

    const second = await withSyncLock('t', async () => 'second');
    release();

    expect(second).toEqual({ ran: false });
    expect(await first).toEqual({ ran: true, value: 'first' });
  });

  it('releases the lease afterwards, even when the work throws', async () => {
    await expect(withSyncLock('t', async () => { throw new Error('boom'); })).rejects.toThrow('boom');
    expect(await withSyncLock('t', async () => 'again')).toEqual({ ran: true, value: 'again' });
  });

  it('takes over a lease left behind by a tab that crashed', async () => {
    const db = await getDb();
    await db.put('kvStore', { key: '__lock_t', value: { owner: 'dead-tab', expiresAt: Date.now() - 1 } });
    expect(await withSyncLock('t', async () => 'ok')).toEqual({ ran: true, value: 'ok' });
  });

  it('respects a live lease held by another tab', async () => {
    const db = await getDb();
    await db.put('kvStore', { key: '__lock_t', value: { owner: 'other-tab', expiresAt: Date.now() + 60000 } });
    expect(await withSyncLock('t', async () => 'nope')).toEqual({ ran: false });
  });
});
