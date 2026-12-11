import baseApi from '../utils/ApiUtils'

export const forgotPasswordServices = async (method, payload = null, params = null) => {
    const response = await baseApi(`/auth/forgot-password`, method, params, payload);
    const body = response.data;
    if (body?.status === 'error') {
        throw body.message || body.errors?.[0] || 'Something went wrong';
    }
    return body;
};

export const resetPasswordServices = async (method, payload = null, params = {}) => {
    const response = await baseApi(`/auth/reset-password`, method, params, payload);
    const body = response.data;
    if (body?.status === 'error') {
        throw body.message || body.errors?.[0] || 'Something went wrong';
    }
    return body;
};

export const userList = async (method, params, payload) => {
    const response = await baseApi(`/users`, method, params, payload);
    return response.data;
};

export const userAction = async (method, id, params, payload) => {
    const response = await baseApi(`/users/${id}`, method, params, payload);
    return response.data;
};

export const changePassword = async (payload) => {
    const response = await baseApi(`/users/me/password`, 'PATCH', null, payload);
    return response.data;
};

export const getUserDzongkhags = async (user_id) => {
    const response = await baseApi(`/users/${user_id}/dzongkhags`, 'GET', null, null);
    return response.data;
};

export const setUserDzongkhags = async (user_id, dzongkhag_ids) => {
    const response = await baseApi(`/users/${user_id}/dzongkhags`, 'PUT', null, { dzongkhag_ids });
    return response.data;
};