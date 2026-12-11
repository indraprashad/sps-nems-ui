import { runPendingQueue, hasRunnableRows } from '../syncService.js';
import { SYNC_CONFIG } from './syncConfig.js';
import { backoffDelay, randomBetween } from './backoff.js';
import { withSyncLock } from './syncLock.js';
import { isServerReachable } from './connectivity.js';
import { getSyncStatus, refreshSyncCounts, updateSyncStatus, markSyncSucceeded } from './syncStatus.js';
import { emptySummary, mergeSummaries, hasNotices, notifySyncSummary } from './syncNotifications.js';

export const UPLOAD_LOCK = 'bfda-sync-upload';

let timer = null;
let timerAt = null;
let inFlight = null;
let backoffUntil = 0;
let failedRuns = 0;
// Open assessment forms: token -> draft id (or null for a new assessment).
const formPauses = new Map();
let deferredSummary = emptySummary();

const isFormOpen = () => formPauses.size > 0;
const pausedGroups = () => new Set(
    [...formPauses.values()].filter(Boolean).map(id => `assessments:${id}`)
);

// Keeps whichever run is due first: a later request never pushes back an
// earlier one, and a non-manual request never jumps ahead of a backoff.
// announce: false schedules without touching the status other tabs see.
const schedule = (delayMs, { announce = true } = {}) => {
    const at = Math.max(Date.now() + delayMs, backoffUntil);
    if (timer && timerAt <= at) return;
    clearTimeout(timer);
    timerAt = at;
    timer = setTimeout(() => { timer = null; timerAt = null; runSync(); }, at - Date.now());
    if (!announce) return;
    // A backoff phase stays visible until the retry runs; only its time changes.
    const { phase } = getSyncStatus();
    updateSyncStatus(phase === 'waiting' || phase === 'offline'
        ? { nextAttemptAt: at }
        : { phase: 'scheduled', nextAttemptAt: at });
};

const enterBackoff = (phase, lastError) => {
    failedRuns++;
    backoffUntil = Date.now() + backoffDelay(failedRuns - 1, SYNC_CONFIG.runBackoffBaseMs, SYNC_CONFIG.runBackoffMaxMs);
    updateSyncStatus({ phase, lastError });
    schedule(0);
};

const leaveBackoff = () => { failedRuns = 0; backoffUntil = 0; };

const deliverSummary = (summary, manual) => {
    // While an officer is filling in an assessment, results wait until the
    // form closes: no snackbars over the form, and no STATE_CHANGE refetches.
    if (isFormOpen() && !manual) {
        deferredSummary = mergeSummaries(deferredSummary, summary);
        return;
    }
    notifySyncSummary(mergeSummaries(deferredSummary, summary));
    deferredSummary = emptySummary();
};

const doRun = async (options) => {
    try {
        return await attemptRun(options);
    } catch (err) {
        // An IndexedDB or other unexpected failure must still leave a retry scheduled.
        enterBackoff('waiting', err?.message || 'Sync failed');
        return { ran: false, reason: 'error' };
    }
};

const attemptRun = async ({ manual }) => {
    const { pending } = await refreshSyncCounts();
    if (pending === 0) {
        leaveBackoff();
        updateSyncStatus({ phase: 'idle', nextAttemptAt: null });
        return { ran: false, reason: 'empty' };
    }
    const skipGroups = pausedGroups();
    if (skipGroups.size > 0 && !(await hasRunnableRows(skipGroups))) {
        // Everything waiting belongs to a draft open in a form; releasing the
        // form requests a sync, so there's no point checking the server now.
        return { ran: false, reason: 'paused' };
    }
    if (!(await isServerReachable())) {
        enterBackoff(navigator.onLine === false ? 'offline' : 'waiting', 'Server unreachable');
        return { ran: false, reason: 'unreachable' };
    }

    const result = await withSyncLock(UPLOAD_LOCK, async () => {
        updateSyncStatus({ phase: 'syncing', lastAttemptAt: Date.now(), nextAttemptAt: null });
        // Other tabs let a 'syncing' phase lapse after a lease (see syncStatus.js).
        const heartbeat = setInterval(() => updateSyncStatus({ phase: 'syncing' }), SYNC_CONFIG.lockLeaseMs / 3);
        try {
            return await runPendingQueue({
                concurrency: isFormOpen() ? 1 : SYNC_CONFIG.uploadConcurrency,
                skipGroups,
                shouldContinue: () => navigator.onLine !== false,
            });
        } finally {
            clearInterval(heartbeat);
        }
    });
    if (!result.ran) {
        // Another tab is already syncing and owns the shared status; check back
        // later in case it closes, without overwriting what it broadcasts.
        schedule(SYNC_CONFIG.pollIntervalMs, { announce: false });
        return { ran: false, reason: 'locked' };
    }

    const summary = result.value;
    deliverSummary(summary, manual);
    await refreshSyncCounts();
    if (summary.aborted) {
        enterBackoff('waiting', summary.aborted === 'auth' ? 'Session problem' : 'Connection lost during sync');
    } else {
        leaveBackoff();
        if (summary.failed === 0) await markSyncSucceeded();
        updateSyncStatus({ phase: 'idle', nextAttemptAt: summary.nextDueAt });
        if (summary.nextDueAt) schedule(summary.nextDueAt - Date.now());
    }
    return { ran: true, summary };
};

// Single-flight within the tab; withSyncLock makes it single-flight across tabs.
const runSync = ({ manual = false } = {}) => {
    if (!inFlight) inFlight = doRun({ manual }).finally(() => { inFlight = null; });
    return inFlight;
};

// For the Sync Offline button: runs now, ignoring backoff and random delay.
export const syncNow = () => {
    leaveBackoff();
    clearTimeout(timer);
    timer = null;
    return runSync({ manual: true });
};

export const requestSync = ({ minDelayMs = 0, maxDelayMs = 0 } = {}) => {
    schedule(randomBetween(minDelayMs, maxDelayMs));
};

// Called by an open assessment form. Returns the release function.
export const pauseSyncForForm = (draftId = null) => {
    const token = Symbol('form');
    formPauses.set(token, draftId);
    return () => {
        formPauses.delete(token);
        if (!isFormOpen() && hasNotices(deferredSummary)) deliverSummary(emptySummary(), true);
        if (!isFormOpen() && getSyncStatus().pending > 0) requestSync({ maxDelayMs: 3000 });
    };
};

// Wires every automatic trigger to the manager. Returns a cleanup function.
export const startSyncManager = () => {
    const onOnline = () => {
        // Connectivity changed, so a backoff from the outage no longer applies.
        leaveBackoff();
        updateSyncStatus({ phase: 'idle' });
        requestSync({ minDelayMs: SYNC_CONFIG.reconnectJitterMinMs, maxDelayMs: SYNC_CONFIG.reconnectJitterMaxMs });
    };
    const onOffline = () => updateSyncStatus({ phase: 'offline' });
    const onVisible = () => {
        if (document.visibilityState === 'visible' && getSyncStatus().pending > 0) requestSync({ maxDelayMs: 3000 });
    };
    // The 'online' event is unreliable on mobile (late or missed on weak
    // reconnects), so this fallback retries - but only while rows are waiting.
    const interval = setInterval(() => {
        if (!timer && !inFlight && getSyncStatus().pending > 0) requestSync({ maxDelayMs: 5000 });
    }, SYNC_CONFIG.pollIntervalMs);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisible);
    requestSync({ minDelayMs: 1000, maxDelayMs: SYNC_CONFIG.bootJitterMaxMs });

    return () => {
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
        document.removeEventListener('visibilitychange', onVisible);
        clearInterval(interval);
        clearTimeout(timer);
        timer = null;
    };
};
