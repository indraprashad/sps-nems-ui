import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  runPendingQueue: vi.fn(),
  hasRunnableRows: vi.fn(),
  isServerReachable: vi.fn(),
  notifySyncSummary: vi.fn(),
  status: { pending: 0 },
}));

vi.mock('../syncService.js', () => ({ runPendingQueue: mocks.runPendingQueue, hasRunnableRows: mocks.hasRunnableRows }));
vi.mock('./connectivity.js', () => ({ isServerReachable: mocks.isServerReachable }));
vi.mock('./syncStatus.js', () => ({
  getSyncStatus: () => mocks.status,
  refreshSyncCounts: async () => ({ pending: mocks.status.pending, failed: 0 }),
  updateSyncStatus: (patch) => Object.assign(mocks.status, patch),
  markSyncSucceeded: vi.fn(async () => { mocks.status.lastSuccessAt = Date.now(); }),
}));
// In-memory stand-in: fake timers stall fake-indexeddb. The real lease is
// covered in syncLock.test.js.
vi.mock('./syncLock.js', () => {
  const held = new Set();
  return {
    withSyncLock: async (name, fn) => {
      if (held.has(name)) return { ran: false };
      held.add(name);
      try { return { ran: true, value: await fn() }; } finally { held.delete(name); }
    },
  };
});
vi.mock('./syncNotifications.js', async (importOriginal) => ({
  ...(await importOriginal()),
  notifySyncSummary: mocks.notifySyncSummary,
}));

const summary = (over = {}) => ({ synced: 0, dropped: 0, expired: 0, rejected: 0, failed: 0, aborted: false, nextDueAt: null, ...over });

let manager;
beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  Object.keys(mocks.status).forEach(k => delete mocks.status[k]);
  mocks.status.pending = 3;
  mocks.runPendingQueue.mockReset().mockResolvedValue(summary({ synced: 3 }));
  mocks.isServerReachable.mockReset().mockResolvedValue(true);
  mocks.hasRunnableRows.mockReset().mockResolvedValue(true);
  mocks.notifySyncSummary.mockReset();
  manager = await import('./syncManager.js');
});

afterEach(() => { vi.useRealTimers(); });

describe('syncManager', () => {
  it('collapses many simultaneous triggers into one run', async () => {
    let release;
    mocks.runPendingQueue.mockImplementation(() => new Promise(r => { release = () => r(summary({ synced: 3 })); }));

    const calls = Array.from({ length: 5 }, () => manager.syncNow());
    await vi.advanceTimersByTimeAsync(0);
    release();
    await Promise.all(calls);

    expect(mocks.runPendingQueue).toHaveBeenCalledTimes(1);
  });

  it('collapses repeated automatic requests into a single scheduled run', async () => {
    for (let i = 0; i < 10; i++) manager.requestSync({ maxDelayMs: 1000 });
    await vi.advanceTimersByTimeAsync(1000);
    expect(mocks.runPendingQueue).toHaveBeenCalledTimes(1);
  });

  it('waits a random 2-30s after reconnecting instead of syncing immediately', async () => {
    const stop = manager.startSyncManager();
    await vi.advanceTimersByTimeAsync(10000); // let the boot run finish
    mocks.runPendingQueue.mockClear();

    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(1999);
    expect(mocks.runPendingQueue).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(28001);
    expect(mocks.runPendingQueue).toHaveBeenCalledTimes(1);
    stop();
  });

  it('does not send anything when the server is unreachable, and backs off exponentially', async () => {
    mocks.isServerReachable.mockResolvedValue(false);
    const checkTimes = [];
    mocks.isServerReachable.mockImplementation(async () => { checkTimes.push(Date.now()); return false; });

    await manager.syncNow();
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);

    expect(mocks.runPendingQueue).not.toHaveBeenCalled();
    const gaps = checkTimes.slice(1).map((t, i) => t - checkTimes[i]);
    expect(gaps.length).toBeGreaterThan(3);
    expect(gaps.length).toBeLessThan(12); // ~5 checks in 10 min, not 30 like the old 20s timer
    expect(gaps[3]).toBeGreaterThan(gaps[0]);
    gaps.forEach(g => expect(g).toBeLessThanOrEqual(5 * 60 * 1000));
  });

  it('backs off after a run cut short by a network drop, then recovers', async () => {
    mocks.runPendingQueue
      .mockResolvedValueOnce(summary({ synced: 1, aborted: 'network' }))
      .mockResolvedValueOnce(summary({ synced: 2 }));

    await manager.syncNow();
    expect(mocks.status.phase).toBe('waiting');
    expect(mocks.status.nextAttemptAt).toBeGreaterThan(Date.now());
    expect(mocks.status.lastSuccessAt).toBeUndefined();

    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);
    expect(mocks.runPendingQueue).toHaveBeenCalledTimes(2);
    expect(mocks.status.lastSuccessAt).toBeTruthy();
  });

  it('skips the run when another tab holds the lock', async () => {
    const { withSyncLock } = await import('./syncLock.js');
    let releaseOther;
    const otherTab = withSyncLock(manager.UPLOAD_LOCK, () => new Promise(r => { releaseOther = r; }));
    await vi.advanceTimersByTimeAsync(0);
    mocks.status.phase = 'syncing'; // as broadcast by the tab holding the lock

    const result = await manager.syncNow();

    expect(result).toMatchObject({ ran: false, reason: 'locked' });
    expect(mocks.runPendingQueue).not.toHaveBeenCalled();
    // The tab holding the lock owns the shared phase - this tab must not overwrite it.
    expect(mocks.status.phase).toBe('syncing');
    releaseOther();
    await otherTab;
  });

  it('runs quietly while an assessment form is open, then reports when it closes', async () => {
    const release = manager.pauseSyncForForm('draft-1');
    manager.requestSync();
    await vi.advanceTimersByTimeAsync(0);

    expect(mocks.runPendingQueue).toHaveBeenCalledWith(expect.objectContaining({ concurrency: 1 }));
    expect([...mocks.runPendingQueue.mock.calls[0][0].skipGroups]).toEqual(['assessments:draft-1']);
    expect(mocks.notifySyncSummary).not.toHaveBeenCalled();

    release();
    expect(mocks.notifySyncSummary).toHaveBeenCalledWith(expect.objectContaining({ synced: 3 }));
  });

  it('keeps retrying after an unexpected error instead of stopping for good', async () => {
    mocks.runPendingQueue
      .mockRejectedValueOnce(new Error('IndexedDB blew up'))
      .mockResolvedValueOnce(summary({ synced: 3 }));

    const result = await manager.syncNow();
    expect(result).toMatchObject({ ran: false, reason: 'error' });
    expect(mocks.status).toMatchObject({ phase: 'waiting', lastError: 'IndexedDB blew up' });

    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);
    expect(mocks.runPendingQueue).toHaveBeenCalledTimes(2);
  });

  it('skips the server check while every waiting row belongs to the open draft', async () => {
    const release = manager.pauseSyncForForm('draft-1');
    mocks.hasRunnableRows.mockResolvedValue(false);

    const result = await manager.syncNow();

    expect(result).toMatchObject({ ran: false, reason: 'paused' });
    expect(mocks.hasRunnableRows).toHaveBeenCalledWith(new Set(['assessments:draft-1']));
    expect(mocks.isServerReachable).not.toHaveBeenCalled();
    release();
  });

  it('does nothing at all when the queue is empty', async () => {
    mocks.status.pending = 0;
    await manager.syncNow();
    expect(mocks.isServerReachable).not.toHaveBeenCalled();
    expect(mocks.runPendingQueue).not.toHaveBeenCalled();
  });

  it('schedules the next run for when a held-back row becomes due', async () => {
    mocks.runPendingQueue.mockResolvedValueOnce(summary({ failed: 1, nextDueAt: Date.now() + 60000 }));
    await manager.syncNow();
    await vi.advanceTimersByTimeAsync(59000);
    expect(mocks.runPendingQueue).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(mocks.runPendingQueue).toHaveBeenCalledTimes(2);
  });
});
