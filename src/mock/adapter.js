import { AxiosError } from 'axios';
import { match, MockError } from './router';
import { userFromAuthHeader } from './lib/session';
import './handlers';

const API_PREFIX = '/api/v1';
const delay = () => new Promise(r => setTimeout(r, 120 + Math.random() * 180));

// "/api/v1/farms?x=1", "https://host/api/v1/farms" or "/farms" -> { path: "/farms", query }
const parseUrl = (config) => {
    const base = config.baseURL ?? '';
    const full = /^https?:\/\//.test(config.url) || config.url.startsWith(API_PREFIX) ? config.url : `${base}${config.url}`;
    const u = new URL(full, window.location.origin);
    let path = u.pathname;
    if (path.startsWith(API_PREFIX)) path = path.slice(API_PREFIX.length) || '/';
    const query = Object.fromEntries(u.searchParams.entries());
    Object.entries(config.params ?? {}).forEach(([k, v]) => { if (v !== undefined && v !== null) query[k] = v; });
    return { path, query };
};

const parseBody = (data) => {
    if (typeof data !== 'string') return data ?? null;
    try { return JSON.parse(data); } catch { return data; }
};

const respond = (config, status, data, headers = {}) => ({
    data, status, statusText: status === 200 ? 'OK' : 'Error', headers, config, request: {},
});

const fail = (config, status, message) => {
    const response = respond(config, status, { status: 'error', data: null, message, errors: [message] });
    return Promise.reject(new AxiosError(message, status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, config, {}, response));
};

// Answers every axios request from the in-browser mock backend.
export const mockAdapter = async (config) => {
    await delay();
    const method = (config.method ?? 'get').toUpperCase();
    const { path, query } = parseUrl(config);
    const hit = match(method, path);
    if (!hit) {
        console.warn(`[mock api] no handler for ${method} ${path}`);
        return fail(config, 404, `Not available in the demo: ${method} ${path}`);
    }
    try {
        const result = await hit.handler({
            params: hit.params, query, body: parseBody(config.data), user: userFromAuthHeader(config.headers),
        });
        if (result?.__raw) return respond(config, 200, result.data, result.headers);
        return respond(config, 200, { status: 'success', data: result ?? null, message: 'OK', errors: null });
    } catch (err) {
        if (err instanceof MockError) {
            // The real backend reports most business errors as HTTP 200 + status "error".
            if (err.status === 200) return respond(config, 200, { status: 'error', data: null, message: err.message, errors: [err.message] });
            return fail(config, err.status, err.message);
        }
        console.error('[mock api]', method, path, err);
        return fail(config, 500, 'Demo backend error');
    }
};
