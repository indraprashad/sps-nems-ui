import { SYNC_CONFIG } from './syncConfig.js';

// /health lives at the API host's root, not under /api/v1.
const HEALTH_URL = (() => {
    try {
        return new URL('/health', new URL(import.meta.env.VITE_API_URL, window.location.origin)).toString();
    } catch {
        return '/health';
    }
})();

// navigator.onLine only says a network interface is up - on a weak signal it
// stays true while every request times out. A cheap, unauthenticated round
// trip shows something answers before a sync run commits to sending queued
// rows. Any HTTP reply counts as reachable: no-cors still resolves when
// /health sends no CORS headers (it doesn't for every origin), and a 404 or
// 5xx there must not block uploads forever. Only a network error or timeout
// means unreachable. The reply is opaque, so this can't tell a captive portal
// from the API; there the run's first request fails as a network error and
// the run backs off without counting it against any row.
// Static demo: there is no server; the mock backend in src/mock is always
// "reachable" while the browser is online, so no real request is made.
export const isServerReachable = async () =>
    !(typeof navigator !== 'undefined' && navigator.onLine === false);

// Original network health check, kept for when this is wired to a real API.
export const isServerReachableOverNetwork = async (timeoutMs = SYNC_CONFIG.healthTimeoutMs) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        await fetch(HEALTH_URL, { method: 'GET', mode: 'no-cors', cache: 'no-store', signal: controller.signal });
        return true;
    } catch {
        return false;
    } finally {
        clearTimeout(timer);
    }
};
