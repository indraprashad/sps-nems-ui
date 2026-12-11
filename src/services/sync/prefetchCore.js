import axios from 'axios';
import { getStoredToken, getCachedResponse, cacheResponse } from '../../utils/offlineDb';
import { ApiUtils } from '../../utils/ApiUtils';

const DETAIL_CONCURRENCY = 5;
// Farm/assessment details carry mutable state (non-compliance status, follow-up
// flags, sync status) that can change server-side after the first prefetch. A
// bounded TTL lets the next background sync refresh a stale record instead of
// skipping it forever — unlike the truly-static location reference data, which
// is cached indefinitely.
export const DETAIL_TTL = 24 * 60 * 60 * 1000;

export const prefetchAxios = axios.create({ baseURL: import.meta.env.VITE_API_URL, timeout: 15000 });
prefetchAxios.interceptors.request.use((config) => {
    const token = getStoredToken() || {};
    if (token?.token) {
        config.headers = { ...config.headers, Authorization: `Bearer ${token.token}` };
    }
    return config;
});

// An access token that expires mid-download is refreshed through the app's
// shared refresh (see apiAuthRefresh.js) and the request retried once. If the
// refresh fails, that request fails; a rejected refresh token also logs out.
prefetchAxios.interceptors.response.use(undefined, async (error) => {
    const config = error.config;
    if (error.response?.status !== 401 || !config || config._isRetry) throw error;
    let token;
    try {
        token = await ApiUtils.refreshSession();
    } catch {
        throw error;
    }
    return prefetchAxios.request({
        ...config,
        _isRetry: true,
        headers: { ...config.headers, Authorization: `Bearer ${token}` },
    });
});

// Request-level progress for the Sync Offline button, passed down to each
// download step so nothing outside that run can change its totals. The total
// grows as work is discovered (e.g. farm details once the farm list arrives).
export const NO_PROGRESS = { add: () => { }, done: () => { }, finish: () => { } };

export const createProgress = (onProgress, intervalMs = 100) => {
    const state = { done: 0, total: 0 };
    let last = 0;
    const emit = (force) => {
        const now = Date.now();
        if (!force && now - last < intervalMs) return;
        last = now;
        onProgress?.({ ...state });
    };
    return {
        add: (n = 1) => { state.total += n; emit(false); },
        done: (n = 1) => { state.done += n; emit(state.done === state.total); },
        finish: () => { state.done = state.total; emit(true); },
    };
};

// Same envelope the API wraps every response in, for caching data that arrived
// embedded in a sync payload under the URL the screens actually read.
export const apiEnvelope = (data) => ({ status: 'success', data, message: '', errors: [] });

// force refetches even when a cached copy exists (the record is known to have changed).
export const prefetchDetails = async (urls, ttlMs = Infinity, { force = false, progress = NO_PROGRESS } = {}) => {
    let cursor = 0;
    progress.add(urls.length);
    const worker = async () => {
        while (cursor < urls.length) {
            const url = urls[cursor++];
            try {
                if (!force && await getCachedResponse(url, null)) continue;
                const res = await prefetchAxios.get(url);
                await cacheResponse(url, null, res.data, { ttlMs });
            } catch {
                // Best effort: one missing record shouldn't stop the rest of the download.
            } finally {
                progress.done();
            }
        }
    };
    await Promise.all(Array.from({ length: DETAIL_CONCURRENCY }, worker));
};
