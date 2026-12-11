import baseApi from '../utils/ApiUtils';

export const assessmentList = async (method, params, payload) => {
    const response = await baseApi('/assessments', method, params, payload);
    return response.data;
};

export const assessmentListGroupedByFarm = async (params) => {
    const response = await baseApi('/assessments/grouped-by-farm', 'GET', params, null);
    return response.data;
};

export const assessmentAction = async (method, id, params, payload) => {
    const response = await baseApi(`/assessments/${id}`, method, params, payload);
    return response.data;
};

export const createAssessmentWithEvidence = async (formData) => {
    const response = await baseApi('/assessments/with-evidence', 'POST', null, formData);
    return response.data;
};

// Uploads a photo not yet tied to an assessment; the assessment payload claims it
// later via responses[].evidence_ids. Re-sending the same id returns the existing
// photo, so a replayed upload is harmless.
export const uploadUnattachedEvidence = async (file, id, queueGroup) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('id', id);
    const response = await baseApi('/evidence', 'POST', null, formData, undefined, undefined, { queueGroup });
    return response.data;
};

export const listEvidence = async (assessmentId) => {
    const response = await baseApi(`/assessments/${assessmentId}/evidence`, 'GET', null, null);
    return response.data;
};

export const replaceEvidence = async (evidenceId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await baseApi(`/evidence/${evidenceId}`, 'PUT', null, formData);
    return response.data;
};

export const deleteEvidence = async (evidenceId) => {
    const response = await baseApi(`/evidence/${evidenceId}`, 'DELETE', null, null);
    return response.data;
};

// evidence.url is server-supplied and must resolve to a plain root-relative path appended
// to the fixed image origin - rejecting variants like a leading "@" (which axios/the
// browser would parse as URL userinfo, turning the "fixed origin + url" concatenation
// into a request to an attacker-controlled host with the session's bearer token attached).
// The leading "//" exclusion blocks a protocol-relative value from ever being handed to
// axios/fetch as a standalone absolute URL elsewhere - it isn't exploitable through this
// specific string-concatenation call site, but must never be treated as "safe" regardless.
const isSafeEvidencePath = (url) => typeof url === 'string' && /^\/(?!\/)[A-Za-z0-9/_.-]*$/.test(url);

export const getEvidenceFile = async (url) => {
    if (!isSafeEvidencePath(url)) {
        return Promise.reject(new Error('Unsafe evidence URL'));
    }
    return baseApi(`${import.meta.env.VITE_IMAGE_BASE_URL}${url}`, 'GET', null, null, 'blob');
};

// Server only allows this for draft/queued assessments, by their inspector or
// an admin, and removes the assessment's evidence files with it.
export const deleteAssessment = async (id) => {
    const response = await baseApi(`/assessments/${id}`, 'DELETE', null, null);
    return response.data;
};

export const submitAssessment = async (id) => {
    const response = await baseApi(`/assessments/${id}/submit`, 'POST', null, null);
    return response.data;
};

export const createFollowUp = async (id, payload) => {
    const response = await baseApi(`/assessments/${id}/follow-up`, 'POST', null, payload);
    return response.data;
};

export const getChecklist = async (params) => {
    const response = await baseApi('/assessments/checklist', 'GET', params, null);
    return response.data;
};

export const createNonRegisteredFarm = async (payload, queueGroup) => {
    const response = await baseApi('/farms/non-registered', 'POST', null, payload, undefined, undefined, { queueGroup });
    return response.data;
};

export const getScoringConfig = async () => {
    const response = await baseApi('/assessments/scoring-config', 'GET', null, null);
    return response.data;
};

export const updateScoringConfig = async (payload) => {
    const response = await baseApi('/assessments/scoring-config', 'PUT', null, payload);
    return response.data;
};

export const setChecklistItemCritical = async (itemId, isCritical, version = '1.0') => {
    const response = await baseApi(`/assessments/checklist/${itemId}/critical`, 'PATCH', { version }, { is_critical: isCritical });
    return response.data;
};

export const createChecklistItem = async (payload, version = '1.0') => {
    const response = await baseApi('/assessments/checklist', 'POST', { version }, payload);
    return response.data;
};

export const getChecklistItem = async (itemId, version = '1.0') => {
    const response = await baseApi(`/assessments/checklist/${itemId}`, 'GET', { version }, null);
    return response.data;
};

export const updateChecklistItem = async (itemId, payload, version = '1.0') => {
    const response = await baseApi(`/assessments/checklist/${itemId}`, 'PUT', { version }, payload);
    return response.data;
};

export const deleteChecklistItem = async (itemId, version = '1.0') => {
    const response = await baseApi(`/assessments/checklist/${itemId}`, 'DELETE', { version }, null);
    return response.data;
};

export const notifyFollowUpNc = async (id) => {
    const response = await baseApi(`/assessments/${id}/notify-nc`, 'POST', null, null);
    return response.data;
};

export const pushAssessmentToPpfrs = async (id) => {
    const response = await baseApi(`/assessments/${id}/push-to-ppfrs`, 'POST', null, null);
    const body = response.data;
    if (body?.status === 'error') {
        throw body.message || body.errors?.[0] || 'Something went wrong';
    }
    return body;
};

export const listChecklistDomains = async (params) => {
    const response = await baseApi('/assessments/domains', 'GET', params, null);
    return response.data;
};

export const createChecklistDomain = async (payload) => {
    const response = await baseApi('/assessments/domains', 'POST', null, payload);
    return response.data;
};

export const updateChecklistDomain = async (code, payload) => {
    const response = await baseApi(`/assessments/domains/${code}`, 'PUT', null, payload);
    return response.data;
};

export const deleteChecklistDomain = async (code) => {
    const response = await baseApi(`/assessments/domains/${code}`, 'DELETE', null, null);
    return response.data;
};
