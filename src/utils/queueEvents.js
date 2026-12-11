// Tells every open tab that the pendingActions store changed, so the sync
// status (pending/failed counts) can refresh without polling IndexedDB.
// BroadcastChannel never delivers to the sender's own instance, so the same
// tab is notified through a local listener set instead.
const CHANNEL_NAME = 'bfda-offline-queue';
// A sync run changes a row hundreds of times; listeners re-read IndexedDB on
// every event, so changes are coalesced into at most one event per window.
const EMIT_THROTTLE_MS = 300;
const localListeners = new Set();
let channel = null;
let emitTimer = null;

const getChannel = () => {
    if (channel || typeof BroadcastChannel === 'undefined') return channel;
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = () => localListeners.forEach(cb => cb());
    return channel;
};

const notify = () => {
    emitTimer = null;
    localListeners.forEach(cb => cb());
    try { getChannel()?.postMessage('changed'); } catch { /* other tabs fall back to their own refresh */ }
};

export const emitQueueChanged = () => {
    if (!emitTimer) emitTimer = setTimeout(notify, EMIT_THROTTLE_MS);
};

export const onQueueChanged = (cb) => {
    getChannel();
    localListeners.add(cb);
    return () => localListeners.delete(cb);
};
