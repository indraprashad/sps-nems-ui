import baseApi from '../utils/ApiUtils'

export const farmList = async (method, params, payload) => {
    const response = await baseApi(`/farms`, method, params, payload);
    return response.data;
};

export const farmAction = async (method, id, params, payload) => {
    const response = await baseApi(`/farms/${id}`, method, params, payload);
    return response.data;
};

export const getFarmProfile = async (farm_id) => {
    const response = await baseApi(`/farms/${farm_id}/profile`, 'GET', null, null);
    return response.data;
};

export const createFarmProfile = async (farm_id, payload) => {
    const response = await baseApi(`/farms/${farm_id}/profile`, 'POST', null, payload);
    return response.data;
};

export const updateFarmProfile = async (farm_id, payload) => {
    const response = await baseApi(`/farms/${farm_id}/profile`, 'PUT', null, payload);
    return response.data;
};
