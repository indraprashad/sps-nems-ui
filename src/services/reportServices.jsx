import baseApi from '../utils/ApiUtils';

export const getRiskMap = async (params) => {
    const response = await baseApi('/reports/risk-map', 'GET', params, null);
    return response.data;
};

export const exportPdf = async (params) => {
    return baseApi('/reports/export/excel', 'GET', params, null, 'blob');
};

export const getImprovementNotice = async (assessmentId) => {
    return baseApi(`/reports/improvement-notice/${assessmentId}`, 'GET', null, null, 'blob');
};

export const getComplianceReport = async (assessmentId) => {
    return baseApi(`/reports/compliance-report/${assessmentId}`, 'GET', null, null, 'blob');
};

export const getSuspensionReport = async (assessmentId) => {
    return baseApi(`/reports/suspension-report/${assessmentId}`, 'GET', null, null, 'blob');
};
