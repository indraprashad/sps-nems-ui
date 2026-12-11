import baseApi from '../utils/ApiUtils';

export const ncList = async (method, params) => {
    const response = await baseApi('/non-compliances', method, params, null);
    return response.data;
};
