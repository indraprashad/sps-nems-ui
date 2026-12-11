import baseApi from '../utils/ApiUtils'
import { purgeAuthPendingActions, clearUserOfflineData, deleteOfflineDb, getStoredToken, setStoredToken, getStoredUser, setStoredUser, clearAuthStorage } from '../utils/offlineDb'
import { bumpSessionGeneration } from '../utils/apiAuthRefresh'
import { LOGIN, SNACKBAR_OPEN } from '../reducers/ActionTypes'

export const authService = {
    login: async (response, dispatch) => {
        const { token, refresh_token, user, is_first_login } = response.data;
        const tokenSaved = setStoredToken({ token, refresh_token });
        const userSaved = setStoredUser(user);
        dispatch({ type: LOGIN, payload: { ...user, token, refresh_token, is_first_login: !!is_first_login } });
        if (!tokenSaved || !userSaved) {
            dispatch({
                type: SNACKBAR_OPEN,
                payload: { isNotify: true, severity: 'warning', message: "Your browser didn't let this app save your sign-in, so you'll need to sign in again after closing this tab. Free up browser storage or leave private browsing to stay signed in." },
            });
        }
    },

    logout: async () => {
        // Bump before anything else so a token refresh that is mid-flight right now is
        // guaranteed to see the new generation when it resolves and discard itself instead
        // of silently reviving the session this call is tearing down (see apiAuthRefresh.js).
        bumpSessionGeneration();
        const stored = getStoredToken() || {};
        try {
            // /auth/logout is deliberately never queued while offline (see ApiUtils.jsx) -
            // it either reaches the server now or is skipped, so a plaintext refresh token
            // never sits in the offline queue waiting to be replayed under another session.
            if (navigator.onLine) {
                await baseApi('/auth/logout', 'post', null, { refresh_token: stored.refresh_token });
            }
        } finally {
            clearAuthStorage();
            sessionStorage.clear();
            // Signing out deletes the whole offline database, so nothing this user
            // left on the device survives (pentest 5.1). The sign-out dialog warns
            // first if unsynced work would be lost. If the delete can't complete,
            // fall back to emptying the stores.
            await deleteOfflineDb()
                .catch(() => clearUserOfflineData())
                .catch(() => purgeAuthPendingActions());
        }
    },

    getCurrentUser: async () => {
        return getStoredUser();
    },

    isAuthenticated: async () => {
        const stored = getStoredToken();
        return !!stored?.token;
    },
}
