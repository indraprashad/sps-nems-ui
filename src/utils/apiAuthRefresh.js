import axios from "axios";
import { IS_LOADING, IS_NOT_LOADING, SNACKBAR_OPEN, LOGIN, LOGOUT } from "../reducers/index.js";
import { getStoredToken, setStoredToken, getStoredUser, clearAuthStorage } from "./authStorage.js";
import { clearUserOfflineData } from "./offlineWipe.js";
import { extractErrorMessage } from "./apiErrors.js";

const refreshAxios = axios.create({ baseURL: import.meta.env.VITE_API_URL, timeout: 10000 });

// True only when the server explicitly rejected the refresh token (expired/revoked).
// False for network errors, timeouts, or no response - those are transient and shouldn't log the user out.
const isAuthRejection = (error) => error?.response?.status === 401 || error?.response?.status === 403;

// Bumped by every logout (explicit or forced). A refresh in flight when logout fires
// captures the generation beforehand and, on resolving afterwards, notices the bump and
// discards its result instead of silently reviving the session that was just torn down.
let sessionGeneration = 0;
export const bumpSessionGeneration = () => { sessionGeneration += 1; return sessionGeneration; };
export const getSessionGeneration = () => sessionGeneration;

// Refresh tokens are single-use: the backend rotates them and revokes the old one,
// so two tabs refreshing with the same token at once would get one of them refused.
// Every tab takes this lock before refreshing; without Web Locks it runs unlocked.
const REFRESH_LOCK = 'bfda-token-refresh';
const withRefreshLock = (fn) => (
    typeof navigator !== 'undefined' && navigator.locks?.request
        ? navigator.locks.request(REFRESH_LOCK, fn)
        : fn()
);

const API_ORIGIN = new URL(import.meta.env.VITE_API_URL, window.location.origin).origin;

// Credentials must never follow a request off the configured API origin - a malformed
// or attacker-supplied absolute URL (e.g. one smuggling userinfo like "@evil.host") must
// not walk away with the session's bearer token.
const resolvesToApiOrigin = (config) => {
    try {
        return new URL(config.url, config.baseURL || API_ORIGIN).origin === API_ORIGIN;
    } catch {
        return false;
    }
};

export const createAuthInterceptors = (ApiUtils) => {
    let refreshInFlight = null;

    const changeLoaderStatus = () => {
        ApiUtils.dispatch({ type: IS_LOADING, payload: { isLoad: false } });
        ApiUtils.dispatch({ type: IS_NOT_LOADING, payload: true });
    };

    const doTokenRefresh = async () => {
        const stored = getStoredToken() || {};
        if (!stored.refresh_token) {
            const err = new Error('No refresh token');
            err.response = { status: 401 };
            throw err;
        }
        const generationAtStart = sessionGeneration;
        const res = await refreshAxios.post('/auth/refresh', { refresh_token: stored.refresh_token });
        if (sessionGeneration !== generationAtStart) {
            // Logout happened while this refresh was in flight - the session was
            // deliberately torn down, so this now-stale result must never resurrect it.
            const err = new Error('Session ended during refresh');
            err.response = { status: 401 };
            throw err;
        }
        // The backend refuses an invalid or expired refresh token with HTTP 200 and
        // { status: 'error', data: null } instead of a 401, so that counts as a rejection.
        const body = res.data;
        if (body?.status === 'error' || !body?.data?.token) {
            const err = new Error(body?.message || 'Refresh token rejected');
            err.response = { status: 401 };
            throw err;
        }
        const { token, refresh_token } = body.data;
        setStoredToken({ token, refresh_token });
        const user = getStoredUser() || {};
        ApiUtils.dispatch({ type: LOGIN, payload: { ...user, token, refresh_token } });
        return token;
    };

    const forceLogout = async () => {
        bumpSessionGeneration();
        sessionStorage.clear();
        clearAuthStorage();
        // Cached registry/assessment data goes; the offline queue and saved
        // draft edits stay so an expired session doesn't destroy field work.
        clearUserOfflineData({ keepUnsynced: true }).catch(() => { });
        ApiUtils.dispatch({ type: LOGOUT });
        ApiUtils.navigate('/login');
    };

    // Single-flight: every caller that hits an expired access token at the same time
    // (app requests and the Sync Offline download alike) shares one refresh. Only the
    // server explicitly rejecting the refresh token ends the session; a network error
    // or timeout (e.g. offline) keeps it, and the next request tries again.
    // Another tab has refreshed since this tab's refresh token was read: use its
    // tokens (localStorage is shared) instead of sending the now-revoked one.
    const refreshedElsewhere = (staleRefreshToken) => {
        const current = getStoredToken();
        if (!current?.token || current.refresh_token === staleRefreshToken) return null;
        ApiUtils.dispatch({ type: LOGIN, payload: { ...(getStoredUser() || {}), ...current } });
        return current.token;
    };

    const refreshSession = () => {
        if (!refreshInFlight) {
            const staleRefreshToken = getStoredToken()?.refresh_token;
            refreshInFlight = withRefreshLock(async () => (
                refreshedElsewhere(staleRefreshToken) ?? doTokenRefresh()
            ))
                .catch(async (refreshError) => {
                    if (isAuthRejection(refreshError)) {
                        // Without Web Locks another tab can still win the race; keep its session.
                        const token = refreshedElsewhere(staleRefreshToken);
                        if (token) return token;
                        await forceLogout();
                    }
                    throw refreshError;
                })
                .finally(() => { refreshInFlight = null; });
        }
        return refreshInFlight;
    };

    const requestInterceptor = async (config) => {
        if (resolvesToApiOrigin(config)) {
            const token = getStoredToken() || {};
            if (token?.token) {
                config.headers = { ...config.headers, Authorization: `Bearer ${token.token}` };
            }
        }
        ApiUtils.dispatch({ type: IS_LOADING, payload: { isLoad: ApiUtils.state.loaderState } });
        return config;
    };

    const requestErrorHandler = (error) => {
        changeLoaderStatus();
        const message = extractErrorMessage(error);
        ApiUtils.dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: "error", message } });
        return Promise.reject(message);
    };

    const responseInterceptor = (response) => {
        changeLoaderStatus();
        return response;
    };

    const responseErrorHandler = async (error) => {
        changeLoaderStatus();
        // Queue replay (services/sync/queueReplay.js) classifies failures by HTTP
        // status, so it needs the raw axios error - not the message string every
        // other caller gets - and it reports results itself instead of a snackbar per row.
        if (error.config?._replay && error.response?.status !== 401) {
            return Promise.reject(error);
        }
        if (!error.response) {
            const message = extractErrorMessage(error);
            ApiUtils.dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: "error", message } });
            return Promise.reject(message);
        }

        if (error.response.status === 401) {
            const originalRequest = error.config;
            if (originalRequest._isRetry) {
                await forceLogout();
                return Promise.reject(error);
            }

            originalRequest._isRetry = true;
            let newToken;
            try {
                newToken = await refreshSession();
            } catch {
                return Promise.reject(error);
            }
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return ApiUtils.axios.request(originalRequest);
        }

        const message = extractErrorMessage(error);
        ApiUtils.dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: "error", message } });
        return Promise.reject(message);
    };

    return { requestInterceptor, requestErrorHandler, responseInterceptor, responseErrorHandler, refreshSession };
};
