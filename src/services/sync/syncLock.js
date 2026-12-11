import { getDb } from '../../utils/offlineDbCore.js';
import { SYNC_CONFIG } from './syncConfig.js';

// One owner token per acquisition (not per tab), so a second caller in the
// same tab is refused too and can never release someone else's lease.
const newOwner = () => crypto.randomUUID?.() ?? `owner-${Date.now()}-${Math.random()}`;
const leaseKey = (name) => `__lock_${name}`;

// Read-check-write inside one readwrite transaction: IndexedDB serialises
// overlapping readwrite transactions on the same store, even across tabs, so
// two tabs can't both see the lease as free.
const acquireLease = async (name, owner, leaseMs) => {
    const db = await getDb();
    const tx = db.transaction('kvStore', 'readwrite');
    const current = (await tx.store.get(leaseKey(name)))?.value;
    if (current && current.owner !== owner && current.expiresAt > Date.now()) {
        await tx.done;
        return false;
    }
    await tx.store.put({ key: leaseKey(name), value: { owner, expiresAt: Date.now() + leaseMs } });
    await tx.done;
    return true;
};

const releaseLease = async (name, owner) => {
    const db = await getDb();
    const tx = db.transaction('kvStore', 'readwrite');
    const current = (await tx.store.get(leaseKey(name)))?.value;
    if (current?.owner === owner) await tx.store.delete(leaseKey(name));
    await tx.done;
};

// Fallback for browsers without the Web Locks API. The lease expires on its
// own so a tab that crashed mid-sync can't block syncing forever; a live tab
// keeps renewing it while it works.
const withLeaseLock = async (name, fn) => {
    const leaseMs = SYNC_CONFIG.lockLeaseMs;
    const owner = newOwner();
    if (!(await acquireLease(name, owner, leaseMs))) return { ran: false };
    const renew = setInterval(() => { acquireLease(name, owner, leaseMs).catch(() => { }); }, leaseMs / 3);
    try {
        return { ran: true, value: await fn() };
    } finally {
        clearInterval(renew);
        await releaseLease(name, owner).catch(() => { });
    }
};

// Runs fn only if no other tab (or call in this tab) currently holds the lock;
// otherwise returns immediately with ran: false rather than queueing behind it.
export const withSyncLock = async (name, fn) => {
    if (typeof navigator !== 'undefined' && navigator.locks?.request) {
        return navigator.locks.request(name, { ifAvailable: true }, async (lock) => (
            lock ? { ran: true, value: await fn() } : { ran: false }
        ));
    }
    return withLeaseLock(name, fn);
};
