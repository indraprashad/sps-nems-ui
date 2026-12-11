import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockRequest } = vi.hoisted(() => ({ mockRequest: vi.fn() }));

vi.mock('../utils/ApiUtils', () => ({
  ApiUtils: { axios: { request: mockRequest }, dispatch: vi.fn(), state: {} },
}));
// In-request retry waits are real backoff delays; skip them in tests.
vi.mock('./sync/backoff.js', async (importOriginal) => ({
  ...(await importOriginal()),
  sleep: () => Promise.resolve(),
}));

import { runPendingQueue } from './syncService.js';
import { getDb } from '../utils/offlineDbCore.js';
import { addPendingAction, queueDraftSubmit, getPendingActions, getFailedPendingActions, setKv, getKv, draftLsKey, setStoredUser, clearAuthStorage } from '../utils/offlineDb.js';

const ok = { data: {} };
const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { isAxiosError: true, response: { status, data: { detail: `HTTP ${status}` } } });
const networkError = () => Object.assign(new Error('Network Error'), { isAxiosError: true, code: 'ERR_NETWORK' });
const sentUrls = () => mockRequest.mock.calls.map(([c]) => `${c.method} ${c.url}`);

const USER = { id: 'u1' };
const queue = (url, extra = {}) => addPendingAction({ url, method: 'POST', data: { a: 1 }, userId: USER.id, ...extra });

beforeEach(async () => {
  mockRequest.mockReset().mockResolvedValue(ok);
  const db = await getDb();
  await db.clear('pendingActions');
  await db.clear('kvStore');
  setStoredUser(USER);
});

describe('runPendingQueue', () => {
  it('replays queued rows, removes them, and sends each row\'s own idempotency key', async () => {
    await queue('/farms/non-registered');
    await queue('/assessments/with-evidence');
    const [a, b] = await getPendingActions();

    const result = await runPendingQueue();

    expect(result.synced).toBe(2);
    expect(await getPendingActions()).toHaveLength(0);
    const keys = mockRequest.mock.calls.map(([c]) => c.headers['Idempotency-Key']);
    expect(keys.sort()).toEqual([a.clientId, b.clientId].sort());
  });

  it('quarantines a row the server forbids instead of stopping the run on it', async () => {
    await queue('/farms/non-registered');
    await queue('/assessments/with-evidence');
    mockRequest.mockRejectedValueOnce(httpError(403));

    const result = await runPendingQueue({ concurrency: 1 });

    expect(result.aborted).toBe(false);
    expect(result).toMatchObject({ rejected: 1, synced: 1 });
    expect(await getFailedPendingActions()).toHaveLength(1);
  });

  it('marks every replayed request so the interceptor hands back the raw error', async () => {
    await queue('/farms/non-registered');
    await runPendingQueue();
    expect(mockRequest.mock.calls[0][0]._replay).toBe(true);
  });

  it('stops on a network error without counting it against any row', async () => {
    await queue('/farms/non-registered');
    await queue('/assessments/with-evidence');
    await queue('/assessments/aaaaaaaa-1111-2222-3333-444444444444/evidence');
    mockRequest.mockRejectedValue(networkError());

    const result = await runPendingQueue({ concurrency: 1 });

    expect(result.aborted).toBe('network');
    expect(mockRequest).toHaveBeenCalledTimes(1);
    const rows = await getPendingActions();
    expect(rows).toHaveLength(3);
    rows.forEach(r => { expect(r.retryCount).toBeUndefined(); expect(r.permanentFailure).toBeUndefined(); });
  });

  it('never quarantines rows however many network-failed runs happen', async () => {
    await queue('/farms/non-registered');
    mockRequest.mockRejectedValue(networkError());
    for (let i = 0; i < 25; i++) await runPendingQueue();
    expect(await getPendingActions()).toHaveLength(1);
    expect(await getFailedPendingActions()).toHaveLength(0);
  });

  it('retries a 5xx in place, then holds the row back with a backoff while other rows continue', async () => {
    await queue('/farms/non-registered');
    await queue('/assessments/with-evidence');
    mockRequest.mockImplementation(async (c) => { if (c.url === '/farms/non-registered') throw httpError(503); return ok; });

    const result = await runPendingQueue();

    expect(sentUrls().filter(u => u.endsWith('/farms/non-registered'))).toHaveLength(3); // 1 + 2 in-request retries
    expect(result).toMatchObject({ synced: 1, failed: 1, aborted: false });
    const [held] = await getPendingActions();
    expect(held.retryCount).toBe(1);
    expect(held.nextAttemptAt).toBeGreaterThan(Date.now());

    mockRequest.mockClear();
    const second = await runPendingQueue();
    expect(mockRequest).not.toHaveBeenCalled();
    expect(second.nextDueAt).toBe(held.nextAttemptAt);
  });

  it('quarantines a rejected row but still syncs the rest', async () => {
    await queue('/farms/non-registered');
    await queue('/assessments/with-evidence');
    mockRequest.mockImplementation(async (c) => { if (c.url === '/farms/non-registered') throw httpError(422); return ok; });

    const result = await runPendingQueue();

    expect(result).toMatchObject({ synced: 1, rejected: 1 });
    const [failed] = await getFailedPendingActions();
    expect(failed.lastError).toBe('HTTP 422');
  });

  it('keeps rows for the same assessment in order and stops the group at the first failure', async () => {
    const id = 'aaaaaaaa-1111-2222-3333-444444444444';
    await queue(`/assessments/${id}/evidence`);
    await queueDraftSubmit(id, { responses: [] });
    mockRequest.mockImplementation(async (c) => { if (c.url.endsWith('/evidence')) throw httpError(500); return ok; });

    await runPendingQueue();

    expect(sentUrls().every(u => u === `POST /assessments/${id}/evidence`)).toBe(true);
    expect(await getPendingActions()).toHaveLength(2);
  });

  it('quarantines the rest of a group behind a rejected row instead of sending it later', async () => {
    const group = 'non-registered:batch-2';
    await queue('/evidence', { groupKey: group });
    await queue('/farms/non-registered', { groupKey: group });
    await queue('/assessments/with-evidence');
    mockRequest.mockImplementation(async (c) => { if (c.url === '/evidence') throw httpError(422); return ok; });

    const result = await runPendingQueue({ concurrency: 1 });

    expect(result).toMatchObject({ rejected: 2, synced: 1 });
    expect(sentUrls()).not.toContain('POST /farms/non-registered');
    const failed = await getFailedPendingActions();
    expect(failed.map(r => r.url).sort()).toEqual(['/evidence', '/farms/non-registered']);
    expect(failed.find(r => r.url === '/farms/non-registered').lastError).toMatch(/^Blocked/);
  });

  it('keeps every row and sends nothing while no user is signed in', async () => {
    await queue('/farms/non-registered');
    clearAuthStorage();

    const result = await runPendingQueue();

    expect(result.aborted).toBe('auth');
    expect(mockRequest).not.toHaveBeenCalled();
    expect(await getPendingActions()).toHaveLength(1);
  });

  it('backs off a row that fails without an HTTP request instead of stopping the run', async () => {
    await queue('/farms/non-registered');
    await queue('/assessments/with-evidence');
    mockRequest.mockImplementation(async (c) => { if (c.url === '/farms/non-registered') throw new TypeError('bad row'); return ok; });

    const result = await runPendingQueue({ concurrency: 1 });

    expect(result).toMatchObject({ aborted: false, failed: 1, synced: 1 });
    const [row] = await getPendingActions();
    expect(row).toMatchObject({ url: '/farms/non-registered', retryCount: 1 });
  });

  it('holds a request back behind unattached evidence uploads queued in its group', async () => {
    const group = 'non-registered:batch-1';
    await queue('/evidence', { groupKey: group });
    await queue('/farms/non-registered', { groupKey: group });
    mockRequest.mockImplementation(async (c) => { if (c.url === '/evidence') throw httpError(500); return ok; });

    await runPendingQueue();

    expect(sentUrls().every(u => u === 'POST /evidence')).toBe(true);
    expect(await getPendingActions()).toHaveLength(2);
  });

  it('does not repeat the draft PATCH after it succeeded but the submit was cut off', async () => {
    const id = 'bbbbbbbb-1111-2222-3333-444444444444';
    await setKv(draftLsKey(id), { form: {} });
    await queueDraftSubmit(id, { responses: [] });
    mockRequest.mockImplementation(async (c) => { if (c.url.endsWith('/submit')) throw networkError(); return ok; });
    await runPendingQueue();
    expect((await getPendingActions())[0].patched).toBe(true);

    mockRequest.mockReset().mockResolvedValue(ok);
    await runPendingQueue();

    expect(sentUrls()).toEqual([`POST /assessments/${id}/submit`]);
    expect(await getPendingActions()).toHaveLength(0);
    expect(await getKv(draftLsKey(id))).toBeNull();
  });

  it('treats a draft the server already submitted as synced, not as a rejection', async () => {
    const id = 'cccccccc-1111-2222-3333-444444444444';
    await queueDraftSubmit(id, { responses: [] });
    mockRequest.mockImplementation(async (c) => {
      if (c.method === 'GET') return { data: { data: { sync_status: 'synced' } } };
      throw httpError(422);
    });

    const result = await runPendingQueue();

    expect(result).toMatchObject({ synced: 1, rejected: 0 });
    expect(await getPendingActions()).toHaveLength(0);
  });

  it('still quarantines a draft-submit the server rejected while it is a draft', async () => {
    const id = 'dddddddd-1111-2222-3333-444444444444';
    await queueDraftSubmit(id, { responses: [] });
    mockRequest.mockImplementation(async (c) => {
      if (c.method === 'GET') return { data: { data: { sync_status: 'draft' } } };
      throw httpError(422);
    });

    expect(await runPendingQueue()).toMatchObject({ rejected: 1 });
    expect(await getFailedPendingActions()).toHaveLength(1);
  });

  it('keeps the row when the server cannot be asked whether the draft was submitted', async () => {
    const id = 'eeeeeeee-1111-2222-3333-444444444444';
    await queueDraftSubmit(id, { responses: [] });
    mockRequest.mockImplementation(async (c) => { throw c.method === 'GET' ? networkError() : httpError(422); });

    expect(await runPendingQueue()).toMatchObject({ aborted: 'network', rejected: 0 });
    expect(await getPendingActions()).toHaveLength(1);
  });

  it('drops another user\'s rows and quarantines rows older than 7 days without sending them', async () => {
    await queue('/farms/non-registered', { userId: 'someone-else' });
    const db = await getDb();
    const oldId = await queue('/assessments/with-evidence');
    const old = await db.get('pendingActions', oldId);
    await db.put('pendingActions', { ...old, timestamp: Date.now() - 8 * 24 * 60 * 60 * 1000 });

    const result = await runPendingQueue();

    expect(mockRequest).not.toHaveBeenCalled();
    expect(result).toMatchObject({ dropped: 1, expired: 1 });
    expect(await getFailedPendingActions()).toHaveLength(1);
  });

  it('quarantines a row with an unsafe URL instead of treating it as a network failure', async () => {
    await queue('@evil.host/steal');
    await queue('/farms/non-registered');

    const result = await runPendingQueue();

    expect(result).toMatchObject({ rejected: 1, synced: 1, aborted: false });
    expect(sentUrls()).toEqual(['POST /farms/non-registered']);
  });

  it('gives a legacy row without a clientId one key and reuses it on every retry', async () => {
    const db = await getDb();
    const id = await db.add('pendingActions', { url: '/farms/non-registered', method: 'POST', userId: USER.id, timestamp: Date.now() });
    mockRequest.mockRejectedValue(networkError());
    await runPendingQueue();
    await runPendingQueue();

    const keys = mockRequest.mock.calls.map(([c]) => c.headers['Idempotency-Key']);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
    expect((await db.get('pendingActions', id)).clientId).toBe(keys[0]);
  });

  it('never has more requests in flight than the concurrency limit', async () => {
    for (let i = 0; i < 12; i++) await queue('/assessments/with-evidence');
    let inFlight = 0;
    let peak = 0;
    mockRequest.mockImplementation(async () => {
      peak = Math.max(peak, ++inFlight);
      await new Promise(r => setTimeout(r, 5));
      inFlight--;
      return ok;
    });

    await runPendingQueue({ concurrency: 3, batchSize: 5 });

    expect(peak).toBe(3);
    expect(await getPendingActions()).toHaveLength(0);
  });

  it('stops between batches when shouldContinue turns false, leaving the rest queued', async () => {
    for (let i = 0; i < 6; i++) await queue('/assessments/with-evidence');
    let calls = 0;

    const result = await runPendingQueue({ concurrency: 1, batchSize: 2, shouldContinue: () => ++calls < 2 });

    expect(result.aborted).toBe('stopped');
    expect(mockRequest).toHaveBeenCalledTimes(4);
    expect(await getPendingActions()).toHaveLength(2);
  });

  it('skips the groups it is told to leave alone (a draft open in a form)', async () => {
    const id = 'ffffffff-1111-2222-3333-444444444444';
    await queueDraftSubmit(id, { responses: [] });
    await queue('/farms/non-registered');

    await runPendingQueue({ skipGroups: new Set([`assessments:${id}`]) });

    expect(sentUrls()).toEqual(['POST /farms/non-registered']);
    expect(await getPendingActions()).toHaveLength(1);
  });

  it('rebuilds a real FormData from the queued shape before sending', async () => {
    await queue('/assessments/aaaaaaaa-1111-2222-3333-444444444444/evidence', {
      data: { __formData: true, entries: [['checklist_item_id', 'B1'], ['file', 'blob-ish']] },
    });

    await runPendingQueue();

    const sent = mockRequest.mock.calls[0][0].data;
    expect(sent).toBeInstanceOf(FormData);
    expect(sent.get('checklist_item_id')).toBe('B1');
  });
});
