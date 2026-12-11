import { putDataset, getDataset, getDatasetMeta, getCachedResponse, cacheResponse } from '../utils/offlineDb';
import { datasetKey } from '../utils/offlineListQuery';
import { CHECKLIST_VERSION } from '../layout/pages/assessment/assessmentConstants.js';
import { prefetchAxios, createProgress, prefetchDetails, DETAIL_TTL, NO_PROGRESS } from './sync/prefetchCore.js';
import { syncFarms, syncAddress } from './sync/syncEndpoints.js';

const MAX_RECORDS = 1000;
const BATCH_SIZE = 100;
const FRESH_WINDOW = 5 * 60 * 1000;
const EVIDENCE_CONCURRENCY = 5;

const inFlight = new Map();

// The per-record endpoints are only a fallback for when the server answers that
// /sync isn't available here (not deployed, or an account with no Dzongkhag).
// A timeout or 5xx fails the step instead: falling back then would send the
// one-request-per-record load this sync path exists to avoid, mid-outage.
const SYNC_UNAVAILABLE = [400, 403, 404, 405, 422];
const unlessSyncUnavailable = (fallback) => (err) => (
    SYNC_UNAVAILABLE.includes(err?.response?.status) ? fallback() : Promise.reject(err)
);

export const prefetchDataset = (url, filterParams = {}, progress = NO_PROGRESS) => {
    if (!navigator.onLine) return Promise.resolve();
    const key = datasetKey(url, filterParams);
    if (inFlight.has(key)) return inFlight.get(key);

    const run = (async () => {
        const meta = await getDatasetMeta(key);
        if (meta && Date.now() - meta.fetchedAt < FRESH_WINDOW) return getDataset(key);

        let records = [];
        let page = 1;
        try {
            while (records.length < MAX_RECORDS) {
                progress.add();
                const res = await prefetchAxios.request({
                    url,
                    method: 'GET',
                    params: { ...filterParams, page, limit: BATCH_SIZE },
                }).finally(() => progress.done());
                const body = res.data?.data ?? {};
                const items = body.items ?? [];
                records = records.concat(items);
                const total = body.total ?? items.length;
                page++;
                if (items.length < BATCH_SIZE || records.length >= total) break;
            }
        } catch {
            return getDataset(key);
        }
        await putDataset(key, records);
        return records;
    })();

    inFlight.set(key, run);
    return run.finally(() => inFlight.delete(key));
};

export const prefetchFarmDetails = async (farms, progress = NO_PROGRESS) => {
    if (!navigator.onLine || !Array.isArray(farms) || farms.length === 0) return;
    const ids = farms.map(f => f.id).filter(Boolean);
    await prefetchDetails([
        ...ids.map(id => `/farms/${id}`),
        ...ids.map(id => `/farms/${id}/profile`),
    ], DETAIL_TTL, { progress });
};

export const prefetchAssessmentDetails = async (assessments, progress = NO_PROGRESS) => {
    if (!navigator.onLine || !Array.isArray(assessments) || assessments.length === 0) return;
    const ids = assessments.map(a => a.id).filter(Boolean);
    await prefetchDetails(ids.map(id => `/assessments/${id}`), DETAIL_TTL, { progress });
};

// Dzongkhag/gewog/village are small, mostly-static administrative reference
// data used by the Non-Registered Farm form's required location dropdowns.
// Unlike farms/assessments they're never listed on their own screen, so
// nothing else in the app naturally warms this cache — without this, those
// dropdowns come up empty offline and the form can't be completed.
export const prefetchLocationData = async (progress = NO_PROGRESS) => {
    if (!navigator.onLine) return { dzongkhags: 0, gewogs: 0, villages: 0 };

    const dzongkhagsUrl = '/address/dzongkhags';
    let dzongkhags = (await getCachedResponse(dzongkhagsUrl, null))?.data;
    if (!dzongkhags) {
        progress.add();
        try {
            const res = await prefetchAxios.get(dzongkhagsUrl);
            await cacheResponse(dzongkhagsUrl, null, res.data, { ttlMs: Infinity });
            dzongkhags = res.data?.data ?? [];
        } catch {
            return { dzongkhags: 0, gewogs: 0, villages: 0 };
        } finally {
            progress.done();
        }
    }

    const dzongkhagIds = (dzongkhags ?? []).map(d => d.id).filter(Boolean);
    await prefetchDetails(dzongkhagIds.map(id => `/address/dzongkhags/${id}/gewogs`), Infinity, { progress });

    const gewogIds = [];
    for (const dzongkhagId of dzongkhagIds) {
        const gewogsUrl = `/address/dzongkhags/${dzongkhagId}/gewogs`;
        const gewogs = (await getCachedResponse(gewogsUrl, null))?.data ?? [];
        gewogs.forEach(g => { if (g.id) gewogIds.push(g.id); });
    }
    await prefetchDetails(gewogIds.map(id => `/address/gewogs/${id}/villages`), Infinity, { progress });

    let villages = 0;
    for (const gewogId of gewogIds) {
        const cached = (await getCachedResponse(`/address/gewogs/${gewogId}/villages`, null))?.data ?? [];
        villages += cached.length;
    }

    return { dzongkhags: dzongkhagIds.length, gewogs: gewogIds.length, villages };
};

const cacheGet = async (url, params, progress) => {
    progress.add();
    try {
        const res = await prefetchAxios.get(url, { params: params ?? undefined });
        await cacheResponse(url, params, res.data, { ttlMs: Infinity });
    } finally {
        progress.done();
    }
};

const collectEvidenceUrls = async (assessmentIds) => {
    const urls = new Set();
    for (const id of assessmentIds) {
        const cached = await getCachedResponse(`/assessments/${id}`, null);
        (cached?.data?.responses ?? []).forEach(r => (r.evidence ?? []).forEach(e => { if (e.url) urls.add(e.url); }));
    }
    return Array.from(urls);
};

const prefetchEvidenceFiles = async (urls, progress) => {
    let cursor = 0;
    progress.add(urls.length);
    const worker = async () => {
        while (cursor < urls.length) {
            const url = `${import.meta.env.VITE_IMAGE_BASE_URL}${urls[cursor++]}`;
            try {
                if (await getCachedResponse(url, null)) continue;
                const res = await prefetchAxios.get(url, { responseType: 'blob' });
                await cacheResponse(url, null, res.data, { ttlMs: Infinity });
            } catch {
                // Best effort: one missing record shouldn't stop the rest of the download.
            } finally {
                progress.done();
            }
        }
    };
    await Promise.all(Array.from({ length: EVIDENCE_CONCURRENCY }, worker));
};

// Evidence photos are only referenced by URL inside each cached assessment
// detail payload (responses[].evidence[].url), so this must run after
// prefetchAssessmentDetails has populated those — see syncOfflineData.
export const prefetchEvidencePhotos = async (assessments, progress = NO_PROGRESS) => {
    if (!navigator.onLine || !Array.isArray(assessments) || assessments.length === 0) return 0;
    const ids = assessments.map(a => a.id).filter(Boolean);
    const urls = await collectEvidenceUrls(ids);
    await prefetchEvidenceFiles(urls, progress);
    return urls.length;
};

// Manual "prepare for offline use" action (triggered from the sidebar button)
// — pulls everything an inspector needs in the field: location reference
// data, checklist/scoring config, and every farm/assessment plus their full
// detail pages. onProgress receives { done, total } requests.
export const syncOfflineData = async (onProgress) => {
    if (!navigator.onLine) {
        throw new Error('You are offline. Connect to the internet to sync data for offline use.');
    }

    const progress = createProgress(onProgress);
    const results = await Promise.allSettled([
        syncAddress(progress).catch(unlessSyncUnavailable(() => prefetchLocationData(progress))),
        syncFarms(progress).catch(unlessSyncUnavailable(() => prefetchDataset('/farms', {}, progress).then(async (records) => {
            await prefetchFarmDetails(records, progress);
            return records.length;
        }))),
        prefetchDataset('/assessments', {}, progress).then(async (records) => {
            await prefetchAssessmentDetails(records, progress);
            const evidencePhotos = await prefetchEvidencePhotos(records, progress);
            return { assessments: records.length, evidencePhotos };
        }),
        cacheGet('/assessments/checklist', { version: CHECKLIST_VERSION }, progress),
        cacheGet('/assessments/scoring-config', null, progress),
    ]);
    progress.finish();
    const [location, farms, assessments] = results;
    const failed = results.filter(r => r.status === 'rejected').length;

    return {
        dzongkhags: location.value?.dzongkhags ?? 0,
        gewogs: location.value?.gewogs ?? 0,
        villages: location.value?.villages ?? 0,
        farms: farms.value ?? 0,
        assessments: assessments.value?.assessments ?? 0,
        evidencePhotos: assessments.value?.evidencePhotos ?? 0,
        failed,
    };
};
