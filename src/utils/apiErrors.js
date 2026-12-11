export const extractErrorMessage = (error) => {
    if (!error.response) return error.message || 'Network error';
    const errData = error.response.data;
    const detail = errData?.detail;
    let detailMsg = null;
    if (Array.isArray(detail)) {
        detailMsg = detail.map(d => d.msg || d.message || String(d)).filter(Boolean).join(', ');
    } else if (typeof detail === 'string') {
        detailMsg = detail;
    }
    const errors = errData?.errors;
    let errorsMsg = null;
    if (Array.isArray(errors)) {
        errorsMsg = errors.join(', ');
    } else if (typeof errors === 'string') {
        errorsMsg = errors;
    }
    return errData?.message || errData?.error || detailMsg || errorsMsg
        || `Something went wrong (${error.response.status})`;
};
