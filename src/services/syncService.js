import { getPendingActions, removePendingAction, markPendingActionFailed, recordPendingActionRetry, getStoredUser } from '../utils/offlineDb';
import { SYNC_CONFIG } from './sync/syncConfig.js';
import { backoffDelay } from './sync/backoff.js';
import { classifyError, groupKeyFor, replayAction } from './sync/queueReplay.js';
import { emptySummary } from './sync/syncNotifications.js';

// A row queued this long ago has almost certainly been overtaken by newer server
// state - replaying it blind risks clobbering a more recent change, so it's
// quarantined instead of replayed once it's this stale.
const MAX_QUEUE_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const isExpired = (action, now) => typeof action.timestamp === 'number' && (now - action.timestamp) > MAX_QUEUE_AGE_MS;
const isDue = (action, now) => !action.nextAttemptAt || action.nextAttemptAt <= now;

const errorText = (err) => err?.response?.data?.detail ?? err?.response?.data?.message ?? err?.message ?? 'Unknown error';

// True when a pending row lies outside the given groups (e.g. drafts open in a form).
export const hasRunnableRows = async (skipGroups) => (
    (await getPendingActions()).some(action => !skipGroups.has(groupKeyFor(action)))
);

// Wrong-user rows are dropped and stale rows quarantined before anything is sent.
const screenActions = async (actions, summary, now) => {
    const currentUser = getStoredUser() || {};
    const runnable = [];
    for (const action of actions) {
        // A row queued by a previous session on this device must never execute under
        // the session now signed in - drop it rather than run it as the wrong user.
        if (action.userId != null && action.userId !== currentUser.id) {
            await removePendingAction(action.id);
            summary.dropped++;
        } else if (isExpired(action, now)) {
            await markPendingActionFailed(action.id, 'Queued too long');
            summary.expired++;
        } else {
            runnable.push(action);
        }
    }
    return runnable;
};

const groupActions = (actions) => {
    const groups = new Map();
    actions.forEach(action => {
        const key = groupKeyFor(action);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(action);
    });
    return groups;
};

// Replays one group in order. Stops at the first row that doesn't succeed so
// a later row (e.g. a submit) never overtakes an earlier one (its evidence).
const runGroup = async (actions, summary, ctx) => {
    for (const action of actions) {
        if (ctx.aborted) return;
        try {
            await replayAction(action);
            await removePendingAction(action.id);
            summary.synced++;
        } catch (err) {
            const kind = classifyError(err);
            if (kind === 'network' || kind === 'auth') {
                // Nothing is recorded against the row: the failure is about the
                // connection/session, and counting it would quarantine healthy
                // rows after a few minutes of weak signal.
                ctx.aborted = kind;
            } else if (kind === 'rejected') {
                await markPendingActionFailed(action.id, errorText(err));
                summary.rejected++;
                // Later rows in the group depend on this one (e.g. the PATCH that
                // claims a rejected photo's evidence id), so they are held back too.
                for (const blocked of actions.slice(actions.indexOf(action) + 1)) {
                    await markPendingActionFailed(blocked.id, `Blocked: an earlier change to this record was rejected (${errorText(err)})`);
                    summary.rejected++;
                }
            } else {
                const delay = backoffDelay(action.retryCount ?? 0, SYNC_CONFIG.rowBackoffBaseMs, SYNC_CONFIG.rowBackoffMaxMs);
                await recordPendingActionRetry(action.id, { nextAttemptAt: Date.now() + delay, lastError: errorText(err) });
                summary.failed++;
            }
            return;
        }
    }
};

const runPool = async (groups, concurrency, summary, ctx) => {
    let cursor = 0;
    const worker = async () => {
        while (!ctx.aborted && cursor < groups.length) {
            await runGroup(groups[cursor++], summary, ctx);
        }
    };
    await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
};

// Replays the offline queue once. Callers must hold the sync lock (see
// syncManager.js) - this function itself does no locking or scheduling.
// - skipGroups: group keys to leave alone (e.g. the draft open in a form)
// - shouldContinue: checked between batches; false ends the run early
// Returns a summary plus aborted ('network' | 'auth' | 'stopped' | false)
// and nextDueAt (when the earliest held-back row becomes due).
export const runPendingQueue = async ({
    concurrency = SYNC_CONFIG.uploadConcurrency,
    batchSize = SYNC_CONFIG.batchSize,
    skipGroups = new Set(),
    shouldContinue = () => true,
} = {}) => {
    const summary = emptySummary();
    // Rows only replay under a signed-in user. Without one (the login page, or
    // just after logout) the user check below can't tell whose rows these are,
    // so nothing is sent or dropped until someone signs in.
    if (!getStoredUser()?.id) return { ...summary, aborted: 'auth', nextDueAt: null };
    const ctx = { aborted: false };
    const now = Date.now();
    const runnable = await screenActions(await getPendingActions(), summary, now);

    const ready = [];
    let nextDueAt = null;
    for (const [key, actions] of groupActions(runnable)) {
        if (skipGroups.has(key)) continue;
        if (!isDue(actions[0], now)) {
            nextDueAt = Math.min(nextDueAt ?? Infinity, actions[0].nextAttemptAt);
            continue;
        }
        ready.push(actions);
    }

    for (let i = 0; i < ready.length && !ctx.aborted; i += batchSize) {
        if (i > 0 && !shouldContinue()) { ctx.aborted = 'stopped'; break; }
        await runPool(ready.slice(i, i + batchSize), concurrency, summary, ctx);
    }

    return { ...summary, aborted: ctx.aborted, nextDueAt };
};
