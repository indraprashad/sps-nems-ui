import baseApi from '../utils/ApiUtils'

export const getDzongkhags = async () => {
    const res = await baseApi('/address/dzongkhags', 'GET', null, null);
    return res.data;
};

export const getGewogs = async (dzongkhag_id) => {
    const res = await baseApi(`/address/dzongkhags/${dzongkhag_id}/gewogs`, 'GET', null, null);
    return res.data;
};

export const getVillages = async (gewog_id) => {
    const res = await baseApi(`/address/gewogs/${gewog_id}/villages`, 'GET', null, null);
    return res.data;
};
