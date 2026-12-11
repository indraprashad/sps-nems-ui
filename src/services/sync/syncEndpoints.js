import { getDataset, putDataset, getKv, setKv, removeKv, cacheResponse, MAX_DATASET_RECORDS } from '../../utils/offlineDb';
import { prefetchAxios, prefetchDetails, apiEnvelope, DETAIL_TTL, NO_PROGRESS } from './prefetchCore.js';

// Bulk download via the backend's /sync endpoints, which return the signed-in
// user's Dzongkhag scope in a few requests instead of one per farm/gewog/village.

const SYNC_PAGE_LIMIT = 500; // backend maximum for /sync/farms
const FARMS_DATASET = '/farms';
const FARMS_CURSOR_KEY = 'sync_farms_cursor';

const scopeKey = (ids) => (ids ?? []).map(String).sort().join(',');

const getJson = async (url, params, progress) => {
    progress.add();
    try {
        const res = await prefetchAxios.get(url, { params });
        return res.data?.data;
    } finally {
        progress.done();
    }
};

const fetchSyncFarms = async (updatedSince, progress) => {
    const items = [];
    let first = null;
    for (let page = 1; ; page++) {
        const body = await getJson('/sync/farms', {
            page,
            limit: SYNC_PAGE_LIMIT,
            ...(updatedSince ? { updated_since: updatedSince } : {}),
        }, progress);
        if (!Array.isArray(body?.items)) throw new Error('Unexpected /sync/farms response');
        first ??= body;
        items.push(...body.items);
        if (body.items.length < SYNC_PAGE_LIMIT || items.length >= body.total) break;
    }
    // removed_ids only comes back on page 1, and page 1's server_time is the
    // earliest of the run, so using it as the next cursor never skips a change.
    return {
        items,
        removedIds: first.removed_ids ?? [],
        serverTime: first.server_time,
        scope: scopeKey(first.dzongkhag_ids),
    };
};

export const mergeFarms = (existing, changed, removedIds) => {
    const drop = new Set([...removedIds, ...changed.map(f => f.id)].map(String));
    return [...changed, ...existing.filter(f => !drop.has(String(f.id)))];
};

// First run (or a Dzongkhag scope change) downloads every farm; later runs only
// ask for what changed since the last run's server_time.
export const syncFarms = async (progress = NO_PROGRESS) => {
    const cursor = await getKv(FARMS_CURSOR_KEY);
    const existing = cursor ? await getDataset(FARMS_DATASET) : null;
    let incremental = !!existing;
    let result = await fetchSyncFarms(incremental ? cursor.serverTime : null, progress);
    if (incremental && result.scope !== cursor.scope) {
        incremental = false;
        result = await fetchSyncFarms(null, progress);
    }

    const records = incremental ? mergeFarms(existing, result.items, result.removedIds) : result.items;
    await putDataset(FARMS_DATASET, records);
    // Records past the dataset cap aren't stored, and an incremental run would
    // never send them again - stay on full runs until everything fits.
    if (records.length <= MAX_DATASET_RECORDS) {
        await setKv(FARMS_CURSOR_KEY, { serverTime: result.serverTime, scope: result.scope });
    } else {
        await removeKv(FARMS_CURSOR_KEY);
    }

    // The profile is embedded in each sync item, so the per-farm /profile request is no longer needed.
    await Promise.all(result.items
        .filter(f => f.profile)
        .map(f => cacheResponse(`/farms/${f.id}/profile`, null, apiEnvelope(f.profile), { ttlMs: DETAIL_TTL })));

    // /farms/{id} also carries the farm's assessment history, which the sync item doesn't.
    const changedIds = new Set(result.items.map(f => String(f.id)));
    const detailUrl = id => `/farms/${id}`;
    if (incremental) {
        await prefetchDetails([...changedIds].map(detailUrl), DETAIL_TTL, { force: true, progress });
    }
    const rest = records.map(f => f.id).filter(id => !incremental || !changedIds.has(String(id)));
    await prefetchDetails(rest.map(detailUrl), DETAIL_TTL, { progress });

    return records.length;
};

// One /sync/address call returns every dzongkhag in scope with its gewogs and
// villages nested; fan it out into the per-level URLs the location dropdowns read.
export const syncAddress = async (progress = NO_PROGRESS) => {
    const body = await getJson('/sync/address', undefined, progress);
    if (!Array.isArray(body?.dzongkhags)) throw new Error('Unexpected /sync/address response');

    // Keep the full dzongkhag list (the dropdown isn't jurisdiction-scoped online either).
    let dzongkhagList = body.dzongkhags;
    try {
        const all = await getJson('/address/dzongkhags', undefined, progress);
        if (Array.isArray(all)) dzongkhagList = all;
    } catch {
        // Fall back to the in-scope dzongkhags.
    }

    const writes = [cacheResponse('/address/dzongkhags', null,
        apiEnvelope(dzongkhagList.map(({ id, name, code }) => ({ id, name, code }))), { ttlMs: Infinity })];
    let gewogs = 0;
    let villages = 0;
    for (const dzongkhag of body.dzongkhags) {
        const dzGewogs = dzongkhag.gewogs ?? [];
        gewogs += dzGewogs.length;
        writes.push(cacheResponse(`/address/dzongkhags/${dzongkhag.id}/gewogs`, null,
            apiEnvelope(dzGewogs.map(({ id, name, code }) => ({ id, name, code }))), { ttlMs: Infinity }));
        for (const gewog of dzGewogs) {
            villages += (gewog.villages ?? []).length;
            writes.push(cacheResponse(`/address/gewogs/${gewog.id}/villages`, null,
                apiEnvelope(gewog.villages ?? []), { ttlMs: Infinity }));
        }
    }
    await Promise.all(writes);
    return { dzongkhags: dzongkhagList.length, gewogs, villages };
};
