import { getDb, endpointGroup } from './offlineDbCore.js';
import { getStoredToken } from './authStorage.js';

const STATIC_PATTERNS = ['/address/', '/assessments/checklist', '/assessments/scoring-config', '/farms/', '/assessments/'];
const STATIC_TTL = 24 * 60 * 60 * 1000;
const DYNAMIC_TTL = 5 * 60 * 1000;
const MAX_ENTRIES_PER_ENDPOINT = 1000;

const makeCacheKey = (url, params) => {
    if (!params || Object.keys(params).length === 0) return url;
    return `${url}?${new URLSearchParams(params).toString()}`;
};

const getTtl = (url) =>
    STATIC_PATTERNS.some((p) => url.includes(p)) ? STATIC_TTL : DYNAMIC_TTL;

const enforceEndpointCap = async (db, url) => {
    const group = endpointGroup(url);
    const all = await db.getAllFromIndex('apiCache', 'timestamp');
    const matching = all.filter(entry => endpointGroup(entry.key) === group);
    if (matching.length <= MAX_ENTRIES_PER_ENDPOINT) return;
    const toEvict = matching
        .sort((a, b) => a.timestamp - b.timestamp)
        .slice(0, matching.length - MAX_ENTRIES_PER_ENDPOINT);
    await Promise.all(toEvict.map(entry => db.delete('apiCache', entry.key)));
};

export const cacheResponse = async (url, params, data, { ttlMs } = {}) => {
    // A response landing after logout must not repopulate the cache that
    // logout just wiped.
    if (!getStoredToken()?.token) return;
    try {
        const db = await getDb();
        await db.put('apiCache', {
            key: makeCacheKey(url, params),
            data,
            timestamp: Date.now(),
            ttlMs: ttlMs ?? null,
        });
        await enforceEndpointCap(db, url);
    } catch {
        // Best effort: a failed cache write only means less data offline.
    }
};

export const getCachedResponse = async (url, params) => {
    try {
        const db = await getDb();
        const entry = await db.get('apiCache', makeCacheKey(url, params));
        if (!entry) return null;
        if (isExpired(entry)) {
            await db.delete('apiCache', entry.key);
            return null;
        }
        return entry.data;
    } catch {
        return null;
    }
};

const isExpired = (entry) => Date.now() - entry.timestamp > (entry.ttlMs ?? getTtl(entry.key));

// Expired rows are useless (reads skip them) but still hold personal data, so
// they're deleted rather than left to pile up. Run once per app start.
export const pruneExpiredApiCache = async () => {
    try {
        const db = await getDb();
        const all = await db.getAll('apiCache');
        await Promise.all(all.filter(isExpired).map(entry => db.delete('apiCache', entry.key)));
    } catch {
        // Best effort.
    }
};
