import axios from "axios";
import { IS_LOADING, IS_NOT_LOADING, SNACKBAR_OPEN } from "../reducers/index.js";
import { cacheResponse, getCachedResponse, addPendingAction, getDataset } from "./offlineDb.js";
import { getStoredUser } from "./authStorage.js";
import { datasetKey, paginateAndFilter } from "./offlineListQuery.js";
import { PREFETCHABLE_LIST_ENDPOINTS, LIST_QUERY_CONFIG, resolveFarmFilterParams } from "./apiOfflineListConfig.js";
import { computeGroupedByFarm } from "./offlineAssessmentGrouping.js";
import { createAuthInterceptors } from "./apiAuthRefresh.js";

axios.defaults.baseURL = import.meta.env.VITE_API_URL;
axios.defaults.timeout = 120000;

export const ApiUtils = {
    axios: axios.create({ baseURL: import.meta.env.VITE_API_URL, timeout: 120000 }),
    dispatch: null,
    state: null,
    navigate: null,
};

const { requestInterceptor, requestErrorHandler, responseInterceptor, responseErrorHandler, refreshSession } = createAuthInterceptors(ApiUtils);
// Shared with clients outside ApiUtils.axios (the Sync Offline download) so an
// expired access token is refreshed once for everyone.
ApiUtils.refreshSession = refreshSession;
ApiUtils.axios.interceptors.request.use(requestInterceptor, requestErrorHandler);
ApiUtils.axios.interceptors.response.use(responseInterceptor, responseErrorHandler);

const simulateLoader = () => {
    if (!ApiUtils.dispatch || !ApiUtils.state) return;
    ApiUtils.dispatch({ type: IS_LOADING, payload: { isLoad: ApiUtils.state.loaderState } });
    ApiUtils.dispatch({ type: IS_LOADING, payload: { isLoad: false } });
    ApiUtils.dispatch({ type: IS_NOT_LOADING, payload: true });
};

// IndexedDB's structured-clone can store File/Blob values but not a live FormData
// instance, so multipart requests (photo evidence uploads) must be decomposed into
// a plain cloneable shape before being queued — see syncService.js for the reverse.
export const serializeForOfflineQueue = (data) => {
    if (data instanceof FormData) {
        return { __formData: true, entries: Array.from(data.entries()) };
    }
    return data;
};

const handleOfflineRead = async (url, params) => {
    const cached = await getCachedResponse(url, params);
    if (cached) return { data: cached };

    if (url === '/assessments/grouped-by-farm') {
        const records = await getDataset(datasetKey('/assessments', {}));
        if (records) return { data: { data: await computeGroupedByFarm(records, params) } };
    } else if (PREFETCHABLE_LIST_ENDPOINTS.includes(url)) {
        const records = await getDataset(datasetKey(url, {}));
        if (records) {
            const resolvedParams = url === '/farms' ? await resolveFarmFilterParams(params) : params;
            return { data: { data: paginateAndFilter(records, resolvedParams, LIST_QUERY_CONFIG[url]) } };
        }
    }

    ApiUtils.dispatch({
        type: SNACKBAR_OPEN,
        payload: { isNotify: true, severity: 'warning', message: 'You are offline and there is no cached data for this page.' },
    });
    return Promise.reject('offline-no-cache');
};

// Only a same-origin, root-relative API path may ever be queued for later replay -
// this blocks absolute/userinfo-bearing URLs (e.g. "@evil.host") from ever landing in
// pendingActions, where they'd later be requested with the session's bearer token attached.
const isQueueableUrl = (url) => typeof url === 'string' && /^\/(?!\/)[A-Za-z0-9/_.-]*$/.test(url);

// Credential-bearing auth calls must never be queued: the caller believes logout/login
// happened locally the instant it's requested, and a queued /auth/logout would sit there
// holding a live refresh token that the server never got told to invalidate, only to be
// replayed later - potentially under a different user's session on the same device.
const isAuthEndpoint = (url) => typeof url === 'string' && url.startsWith('/auth/');

const handleOfflineWrite = async (url, upperMethod, params, data, queueGroup) => {
    if (isAuthEndpoint(url)) {
        return { data: { _offline: true, _localOnly: true } };
    }
    if (!isQueueableUrl(url)) {
        return Promise.reject('offline-invalid-url');
    }
    const user = getStoredUser() || {};
    await addPendingAction({ url, method: upperMethod, params, data: serializeForOfflineQueue(data), userId: user.id ?? null, ...(queueGroup ? { groupKey: queueGroup } : {}) });
    ApiUtils.dispatch({
        type: SNACKBAR_OPEN,
        payload: { isNotify: true, severity: 'warning', message: 'You are offline. This action has been queued and will sync when you reconnect.' },
    });
    return { data: { _offline: true, _pending: true, ...(data && typeof data === 'object' ? data : {}) } };
};

// options.queueGroup: when queued offline, replay this row in that group's order
// (see groupKeyFor in services/sync/queueReplay.js).
const baseApi = async (url, method, params, data, responseType, header, options = {}) => {
    const upperMethod = (method || 'GET').toUpperCase();
    const isRead = upperMethod === 'GET';

    if (!navigator.onLine) {
        simulateLoader();
        return isRead ? handleOfflineRead(url, params) : handleOfflineWrite(url, upperMethod, params, data, options.queueGroup);
    }

    try {
        const response = await ApiUtils.axios.request({ url, method, params, data, responseType, header });
        if (isRead) {
            cacheResponse(url, params, response.data).catch(() => { });
        }
        return response;
    } catch (error) {
        if (isRead && !error.response) {
            const cached = await getCachedResponse(url, params);
            if (cached) return { data: cached };
        }
        throw error;
    }
};

export default baseApi;
