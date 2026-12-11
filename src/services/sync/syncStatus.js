import { getPendingCount, getFailedCount, getKv, setKv } from '../../utils/offlineDb.js';
import { onQueueChanged } from '../../utils/queueEvents.js';
import { SYNC_CONFIG } from './syncConfig.js';

const CHANNEL_NAME = 'bfda-sync-status';
const LAST_SUCCESS_KEY = 'sync_last_success_at';
const COUNT_REFRESH_DEBOUNCE_MS = 200;

// phase: 'idle' | 'scheduled' | 'syncing' | 'waiting' (server unreachable,
// backing off) | 'offline'. Counts come from IndexedDB, which every tab
// shares; the rest is broadcast so all tabs show the same state.
let status = {
    phase: 'idle',
    pending: 0,
    failed: 0,
    lastSuccessAt: null,
    lastAttemptAt: null,
    nextAttemptAt: null,
    lastError: null,
};
const listeners = new Set();
let channel = null;
let initialized = false;
let countTimer = null;
let remoteSyncingTimer = null;

const emit = () => listeners.forEach(cb => cb(status));

const setLocal = (patch) => {
    status = { ...status, ...patch };
    emit();
};

export const getSyncStatus = () => status;

export const refreshSyncCounts = async () => {
    const [pending, failed] = await Promise.all([getPendingCount(), getFailedCount()]);
    setLocal({ pending, failed });
    return { pending, failed };
};

const scheduleCountRefresh = () => {
    clearTimeout(countTimer);
    countTimer = setTimeout(() => { refreshSyncCounts().catch(() => { }); }, COUNT_REFRESH_DEBOUNCE_MS);
};

// A tab that closes or crashes mid-sync never broadcasts the end of its run, so
// a 'syncing' phase heard from another tab lapses after one lock lease. The
// syncing tab re-sends it while it works (see syncManager.js).
const applyRemote = (patch) => {
    setLocal(patch);
    if (!('phase' in patch)) return;
    clearTimeout(remoteSyncingTimer);
    if (patch.phase !== 'syncing') return;
    remoteSyncingTimer = setTimeout(() => {
        if (status.phase === 'syncing') setLocal({ phase: 'idle' });
    }, SYNC_CONFIG.lockLeaseMs);
};

const init = () => {
    if (initialized) return;
    initialized = true;
    if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(CHANNEL_NAME);
        channel.onmessage = (event) => applyRemote(event.data ?? {});
    }
    onQueueChanged(scheduleCountRefresh);
    getKv(LAST_SUCCESS_KEY).then(at => { if (at) setLocal({ lastSuccessAt: at }); }).catch(() => { });
    refreshSyncCounts().catch(() => { });
};

// Counts are deliberately not broadcast - each tab reads them from IndexedDB.
export const updateSyncStatus = (patch) => {
    init();
    const shared = Object.fromEntries(Object.entries(patch).filter(([k]) => k !== 'pending' && k !== 'failed'));
    setLocal(patch);
    try { channel?.postMessage(shared); } catch { /* channel closed - other tabs refresh on their next change */ }
};

export const markSyncSucceeded = async () => {
    const at = Date.now();
    updateSyncStatus({ lastSuccessAt: at, lastError: null });
    await setKv(LAST_SUCCESS_KEY, at).catch(() => { });
};

export const subscribeSyncStatus = (cb) => {
    init();
    listeners.add(cb);
    cb(status);
    return () => listeners.delete(cb);
};
