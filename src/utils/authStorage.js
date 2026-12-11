import { getKv, removeKv } from './offlineKvStore.js';

// The session (access/refresh token + signed-in user) lives in localStorage, not
// IndexedDB: it's read synchronously, is cleared together with the rest of the
// origin's storage, and never mixes with the offline data cache.
const TOKEN_KEY = 'token';
const USER_KEY = 'user';

// setItem throws when storage is full or blocked (e.g. Safari private mode).
// The value is then kept in memory so this tab's session still works, and it
// takes precedence over whatever older value localStorage still holds.
const unsaved = new Map();

const read = (key) => {
    if (unsaved.has(key)) return unsaved.get(key);
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

// Returns false when the value could only be kept in memory for this tab.
const write = (key, value) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        unsaved.delete(key);
        return true;
    } catch {
        unsaved.set(key, value);
        return false;
    }
};

export const getStoredToken = () => read(TOKEN_KEY);

export const setStoredToken = ({ token, refresh_token }) => write(TOKEN_KEY, { token, refresh_token });

// The role claim of a JWT access token, or null. Read only, not verified: the
// server is what enforces roles. This just stops the UI trusting the stored
// user record, which is plain localStorage anyone can edit, whereas editing a
// token's payload breaks its signature and the server rejects it.
export const roleFromToken = (token) => {
    try {
        const part = token.split('.')[1];
        const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
        const role = JSON.parse(atob(b64)).role;
        return typeof role === 'string' ? role : null;
    } catch {
        return null;
    }
};

// The user's role always comes from the current access token; with no readable
// token there is no role, so role-gated UI stays closed.
export const getStoredUser = () => {
    const user = read(USER_KEY);
    if (!user) return null;
    return { ...user, role: roleFromToken(read(TOKEN_KEY)?.token) ?? undefined };
};

export const setStoredUser = (user) => write(USER_KEY, user ?? {});

export const clearAuthStorage = () => {
    unsaved.clear();
    try {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    } catch {
        // Storage blocked - nothing was persisted there to remove.
    }
};

// Earlier builds kept the session in the IndexedDB kvStore. Move it back once
// (so signed-in users aren't logged out by the update) and always wipe the IDB copy.
export const migrateAuthFromIdb = async () => {
    try {
        const idbToken = await getKv(TOKEN_KEY);
        const idbUser = await getKv(USER_KEY);
        if (idbToken?.token && !getStoredToken()) {
            setStoredToken(idbToken);
            if (idbUser) setStoredUser(idbUser);
        }
        await removeKv(TOKEN_KEY);
        await removeKv(USER_KEY);
    } catch {
        // IndexedDB unavailable - nothing to migrate.
    }
};
