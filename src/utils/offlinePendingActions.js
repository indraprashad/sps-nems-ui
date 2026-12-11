import { getDb } from './offlineDbCore.js';
import { getStoredUser } from './authStorage.js';
import { emitQueueChanged } from './queueEvents.js';

// A per-row id that stays the same across every replay attempt, sent as the
// Idempotency-Key so the server can recognise a retry of a request it already
// applied (e.g. the response was lost on a weak connection).
export const newClientId = () => {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const hex = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

const addRow = async (row) => {
    const db = await getDb();
    const id = await db.add('pendingActions', { ...row, clientId: newClientId(), timestamp: Date.now() });
    emitQueueChanged();
    return id;
};

export const addPendingAction = (action) => addRow(action);

export const queueDraftSubmit = async (draftId, payload) => {
    const user = getStoredUser() || {};
    return addRow({
        compound: 'draft-submit',
        draftId,
        data: payload,
        userId: user.id ?? null,
    });
};

// Actions the server has permanently rejected (e.g. validation errors) are
// marked rather than deleted, so retryable network failures keep retrying
// forever as before, but a doomed action stops being replayed — and stops
// re-triggering the "failed to sync" notification — on every sync cycle.
export const getPendingActions = async () => {
    try {
        const db = await getDb();
        const all = await db.getAllFromIndex('pendingActions', 'timestamp');
        return all.filter(a => !a.permanentFailure);
    } catch {
        return [];
    }
};

export const getFailedPendingActions = async () => {
    try {
        const db = await getDb();
        const all = await db.getAllFromIndex('pendingActions', 'timestamp');
        return all.filter(a => a.permanentFailure);
    } catch {
        return [];
    }
};

export const removePendingAction = async (id) => {
    const db = await getDb();
    await db.delete('pendingActions', id);
    emitQueueChanged();
};

// Merges fields into a row (replay progress, retry bookkeeping). patch may be a
// function of the current row, so read-modify-write happens in one transaction.
// Returns the updated row, or null if it was removed meanwhile.
export const updatePendingAction = async (id, patch) => {
    const db = await getDb();
    const tx = db.transaction('pendingActions', 'readwrite');
    const record = await tx.store.get(id);
    if (!record) { await tx.done; return null; }
    const updated = { ...record, ...(typeof patch === 'function' ? patch(record) : patch) };
    await tx.store.put(updated);
    await tx.done;
    return updated;
};

export const markPendingActionFailed = async (id, lastError = null) => {
    const updated = await updatePendingAction(id, { permanentFailure: true, lastError });
    if (updated) emitQueueChanged();
};

// A row the server keeps failing (5xx/429/408) stays queued; it's only held
// back until nextAttemptAt so it doesn't hammer the server every sync run.
// Network failures never reach here - they say nothing about the row itself.
export const recordPendingActionRetry = async (id, { nextAttemptAt, lastError }) => {
    const updated = await updatePendingAction(id, (record) => ({
        retryCount: (record.retryCount || 0) + 1,
        nextAttemptAt,
        lastError,
    }));
    if (updated) emitQueueChanged();
    return updated;
};

export const getPendingCount = async () => (await getPendingActions()).length;

export const getFailedCount = async () => (await getFailedPendingActions()).length;

// Defense in depth: /auth/* calls are never supposed to reach this queue (see
// ApiUtils.jsx), but this sweeps away any stray/legacy row carrying auth endpoints or
// token material so a plaintext credential can never linger here across a logout.
export const purgeAuthPendingActions = async () => {
    const db = await getDb();
    const all = await db.getAll('pendingActions');
    const isAuthRelated = (action) =>
        typeof action.url === 'string' && action.url.startsWith('/auth/');
    await Promise.all(
        all.filter(isAuthRelated).map(action => db.delete('pendingActions', action.id))
    );
};
