const PAGING_KEYS = ['page', 'limit', 'per_page'];

export const datasetKey = (url, params) => {
    const filterEntries = Object.entries(params || {})
        .filter(([key, value]) => !PAGING_KEYS.includes(key) && value !== '' && value != null)
        .sort(([a], [b]) => a.localeCompare(b));
    if (filterEntries.length === 0) return url;
    const qs = filterEntries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');
    return `${url}?${qs}`;
};

export const getPath = (record, path) =>
    path.split('.').reduce((value, key) => (value == null ? value : value[key]), record);

export const matchesFilters = (record, filters, params) => {
    for (const [key, value] of Object.entries(params)) {
        if (value === '' || value == null) continue;
        const def = filters[key];
        if (!def) continue; // undeclared param -> ignored, matching backend behavior of ignoring unknown query params
        const actual = String(getPath(record, def.path) ?? '').toLowerCase();
        const target = String(value).toLowerCase();
        if (def.matchType === 'partial' ? !actual.includes(target) : actual !== target) return false;
    }
    return true;
};

export const paginateAndFilter = (records, params = {}, { searchFields, filters = {} } = {}) => {
    const { page, limit, per_page, search, ...rest } = params;
    const effectivePage = Number(page || 1);
    const effectiveLimit = Number(limit || per_page || 10);

    const filtered = records.filter(record => {
        if (!matchesFilters(record, filters, rest)) return false;
        if (search) {
            const q = String(search).toLowerCase();
            const fields = searchFields ?? Object.keys(record).filter(k => typeof record[k] === 'string');
            if (!fields.some(f => String(getPath(record, f) ?? '').toLowerCase().includes(q))) return false;
        }
        return true;
    });

    const start = (effectivePage - 1) * effectiveLimit;
    return { items: filtered.slice(start, start + effectiveLimit), total: filtered.length };
};
