import { getDb } from './offlineDbCore.js';

export const getKv = async (key) => {
    try {
        const db = await getDb();
        const entry = await db.get('kvStore', key);
        return entry ? entry.value : null;
    } catch {
        return null;
    }
};

export const setKv = async (key, value) => {
    const db = await getDb();
    return db.put('kvStore', { key, value });
};

export const removeKv = async (key) => {
    const db = await getDb();
    return db.delete('kvStore', key);
};

export const DRAFT_KEY_PREFIX = 'bbas_draft_';
export const draftLsKey = id => `${DRAFT_KEY_PREFIX}${id}`;

// crypto.randomUUID() needs a secure context; getRandomValues() has much wider
// support, so it's the fallback instead of Math.random() (not cryptographically
// relevant here — this only tags local records for offline sync bookkeeping —
// but avoids relying on a non-uniform, seedable PRNG for no reason).
const randomSuffix = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(9));
    return Array.from(bytes, b => b.toString(36)).join('');
};

export const getOrCreateDeviceId = async () => {
    let id = await getKv('bbas_device_id');
    if (!id) {
        id = crypto.randomUUID?.() ?? `device-${Date.now()}-${randomSuffix()}`;
        await setKv('bbas_device_id', id);
    }
    return id;
};

export const migrateLocalStorageToIdb = async () => {
    const MIGRATION_FLAG = '__migrated_localStorage_v1';
    if (await getKv(MIGRATION_FLAG)) return;

    try {
        // token/user deliberately stay in localStorage - see authStorage.js.
        const scalarKeys = ['bbas_device_id'];
        const prefixedKeys = Object.keys(localStorage).filter(
            k => k.startsWith('bbas_draft_') || k.startsWith('bbas_device_auth_')
        );

        for (const key of [...scalarKeys, ...prefixedKeys]) {
            const raw = localStorage.getItem(key);
            if (raw === null) continue;
            let value;
            try {
                value = JSON.parse(raw);
            } catch {
                value = raw;
            }
            await setKv(key, value);
            localStorage.removeItem(key);
        }
    } finally {
        await setKv(MIGRATION_FLAG, true);
    }
};
