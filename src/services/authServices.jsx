import baseApi from '../utils/ApiUtils'
import { authService } from './tokenServices'
import { LOGOUT } from '../reducers/ActionTypes'

export const authServices = async (method, url, payload, dispatch, params = null) => {
    const response = await baseApi(url, method, params, payload);
    const body = response.data;
    if (body?.status === 'error') {
        throw body.message || body.errors?.[0] || 'Something went wrong';
    }
    if (body?.data) {
        await authService.login(body, dispatch);
    }
    return body;
};

export const logout = async (dispatch) => {
    try {
        await authService.logout();
    } finally {
        dispatch({ type: LOGOUT });
        // Hard reload so no in-memory state (React/Redux, module caches, open
        // IndexedDB handles) from the signed-out session lives on in this tab.
        window.location.replace(import.meta.env.BASE_URL);
    }
}
