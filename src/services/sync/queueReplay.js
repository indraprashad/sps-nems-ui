import { ApiUtils } from '../../utils/ApiUtils';
import { removeKv, draftLsKey, updatePendingAction, newClientId } from '../../utils/offlineDb';
import { SYNC_CONFIG, IDEMPOTENCY_HEADER } from './syncConfig.js';
import { backoffDelay, sleep } from './backoff.js';

// Mirrors the enqueue-time check in ApiUtils.jsx - a queued row is only ever replayed
// against a same-origin, root-relative API path, never an absolute/userinfo-bearing URL.
export const isQueueableUrl = (url) => typeof url === 'string' && /^\/(?!\/)[A-Za-z0-9/_.-]*$/.test(url);

// 'network': no response at all - says nothing about the row, the run stops.
// 'auth': a 401 surviving the token-refresh interceptor (the session) - also stops the run.
// A 403 is about this record (e.g. the officer lost access to the farm), so it is
// 'rejected' and quarantined rather than blocking every row behind it.
// 'transient': server-side or rate-limit failure - the row backs off and retries.
// 'rejected': the server refused this payload - retrying it unchanged can't succeed.
export const classifyError = (err) => {
    if (err?.unreplayable) return 'rejected';
    const status = err?.response?.status;
    // Only a request that never got a reply says nothing about the row. Any other
    // error without a status (a broken queued row, an IndexedDB failure) backs off
    // on that row alone instead of stopping every run behind it.
    if (!status) return err?.isAxiosError ? 'network' : 'transient';
    if (status === 401) return 'auth';
    if (status === 408 || status === 429 || status >= 500) return 'transient';
    if (status >= 400) return 'rejected';
    return 'transient';
};

// A row that can never be sent safely must be quarantined, not mistaken for
// a network failure (which would stop every sync run behind it).
const unreplayable = (message) => Object.assign(new Error(message), { unreplayable: true });

const deserializeFromOfflineQueue = (data) => {
    if (!data?.__formData) return data;
    const formData = new FormData();
    data.entries.forEach(([key, value]) => formData.append(key, value));
    return formData;
};

// A short in-place retry absorbs a momentary 5xx/429 without giving up the
// row's turn; anything else is returned to the caller straight away.
const sendWithRetry = async (config, idempotencyKey) => {
    for (let attempt = 0; ; attempt++) {
        try {
            return await ApiUtils.axios.request({
                ...config,
                _replay: true,
                headers: { ...config.headers, [IDEMPOTENCY_HEADER]: idempotencyKey },
            });
        } catch (err) {
            if (classifyError(err) !== 'transient' || attempt >= SYNC_CONFIG.requestRetries) throw err;
            await sleep(backoffDelay(attempt, SYNC_CONFIG.requestRetryBaseMs, SYNC_CONFIG.requestRetryBaseMs * 8));
        }
    }
};

// Rows queued before clientId existed get one persisted before their first
// replay, so every later attempt reuses the same key.
const ensureClientId = async (action) => {
    if (action.clientId) return action.clientId;
    const clientId = newClientId();
    await updatePendingAction(action.id, { clientId });
    return clientId;
};

// Throws (as a network/auth error) if the server can't be asked, so an
// unverifiable outcome is never mistaken for a rejection.
const isSubmittedOnServer = async (draftId) => {
    const res = await ApiUtils.axios.request({ url: `/assessments/${draftId}`, method: 'GET', _replay: true });
    return res.data?.data?.sync_status === 'synced';
};

const replayDraftSubmit = async (action, key) => {
    const url = `/assessments/${action.draftId}`;
    if (!isQueueableUrl(url)) throw unreplayable('Unsafe queued draft id');
    try {
        if (!action.patched) {
            await sendWithRetry({ url, method: 'PATCH', data: action.data }, `${key}:patch`);
            await updatePendingAction(action.id, { patched: true });
        }
        await sendWithRetry({ url: `${url}/submit`, method: 'POST' }, `${key}:submit`);
    } catch (err) {
        // If an earlier attempt's response was lost after the server submitted
        // the draft, the server now refuses both the PATCH and the submit
        // ("only drafts can be updated" / "already submitted"). Ask it before
        // treating that refusal as a real rejection the officer must redo.
        if (classifyError(err) !== 'rejected' || !(await isSubmittedOnServer(action.draftId))) throw err;
    }
    await removeKv(draftLsKey(action.draftId));
};

export const replayAction = async (action) => {
    const key = await ensureClientId(action);
    if (action.compound === 'draft-submit') return replayDraftSubmit(action, key);
    if (!isQueueableUrl(action.url)) throw unreplayable('Unsafe queued action URL');
    await sendWithRetry({
        url: action.url,
        method: action.method,
        params: action.params,
        data: deserializeFromOfflineQueue(action.data),
    }, key);
};

const ID_SEGMENT = /^(?:\d+|[0-9a-fA-F-]{8,})$/;

// Rows that touch the same record must replay in the order they were queued
// (evidence uploads before the draft's PATCH+submit), so they share a group
// that is worked through sequentially. Unrelated rows get their own group
// and may run in parallel. A row queued with an explicit groupKey (e.g. a
// POST /evidence upload, whose URL carries no id) joins that group instead.
export const groupKeyFor = (action) => {
    if (action.groupKey) return action.groupKey;
    if (action.compound === 'draft-submit') return `assessments:${action.draftId}`;
    const segments = String(action.url ?? '').split('/').filter(Boolean);
    const idIndex = segments.findIndex(seg => ID_SEGMENT.test(seg));
    if (idIndex > 0) return `${segments[idIndex - 1]}:${segments[idIndex]}`;
    return `row:${action.id}`;
};
