import baseApi from '../utils/ApiUtils'

export const getAuditLogs = async (params) => {
    const response = await baseApi(`/audit-logs`, 'GET', params, null);
    return response.data;
};
