import { getDb } from './offlineDbCore.js';
import { DRAFT_KEY_PREFIX } from './offlineKvStore.js';
import { emitQueueChanged } from './queueEvents.js';

// Removes the signed-in user's data from this device so the next person to use
// the browser can't read it (cached farm registry, owner names, CIDs, phones,
// assessments). The device id and migration flag in kvStore are not user data
// and stay.
//
// keepUnsynced: also keep the offline queue and locally saved draft edits. Used
// when the session ends on its own (refresh rejected) rather than by the user
// choosing to sign out, so field work done offline isn't silently destroyed;
// syncService refuses to replay another account's rows.
export const clearUserOfflineData = async ({ keepUnsynced = false } = {}) => {
    const db = await getDb();
    const stores = keepUnsynced
        ? ['apiCache', 'datasetCache']
        : ['apiCache', 'datasetCache', 'pendingActions', 'kvStore'];
    const tx = db.transaction(stores, 'readwrite');
    const ops = [tx.objectStore('apiCache').clear(), tx.objectStore('datasetCache').clear()];
    if (!keepUnsynced) {
        ops.push(tx.objectStore('pendingActions').clear());
        const kv = tx.objectStore('kvStore');
        const keys = await kv.getAllKeys();
        keys.filter(k => String(k).startsWith(DRAFT_KEY_PREFIX)).forEach(k => ops.push(kv.delete(k)));
    }
    await Promise.all([...ops, tx.done]);
    if (!keepUnsynced) emitQueueChanged();
};

// Unsynced offline work that a sign-out would delete: queued actions (incl.
// ones the server rejected) plus locally saved draft edits.
export const countUnsyncedWork = async () => {
    try {
        const db = await getDb();
        const queued = await db.count('pendingActions');
        const keys = await db.getAllKeys('kvStore');
        return queued + keys.filter(k => String(k).startsWith(DRAFT_KEY_PREFIX)).length;
    } catch {
        return 0;
    }
};
