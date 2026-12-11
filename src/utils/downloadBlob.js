const EXTENSION_BY_MIME = {
    'application/pdf': 'pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'application/vnd.ms-excel': 'xls',
    'text/csv': 'csv',
};

// Named from what the backend actually sent us (Content-Disposition, or
// failing that the blob's own MIME type) — never assume a fixed format here,
// since the export endpoint's output format is decided server-side.
export const filenameFromResponse = (res, fallbackBase) => {
    const disposition = res.headers?.['content-disposition'];
    const match = disposition && /filename="?([^"]+)"?/i.exec(disposition);
    if (match?.[1]) return match[1];
    const ext = EXTENSION_BY_MIME[res.data?.type];
    return ext ? `${fallbackBase}.${ext}` : fallbackBase;
};

export const downloadBlobResponse = (res, fallbackBase) => {
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = filenameFromResponse(res, fallbackBase);
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
};
