import baseApi from '../utils/ApiUtils';

export const lookupCitizen = async (cid) => {
    const response = await baseApi(`/citizens/${cid}`, 'GET', null, null);
    return response.data;
};
