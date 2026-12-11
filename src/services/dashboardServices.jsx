import baseApi from '../utils/ApiUtils';

export const getDashboardSummary = async (params) => {
    const response = await baseApi('/dashboard/summary', 'GET', params, null);
    return response.data;
};
