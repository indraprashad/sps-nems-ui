// Tiny path router: route('GET', '/farms/:id', handler).
const table = [];

export class MockError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export const route = (method, pattern, handler) => {
    const keys = [];
    const regex = new RegExp(`^${pattern.replace(/:([a-z_]+)/gi, (_, k) => { keys.push(k); return '([^/]+)'; })}/?$`);
    table.push({ method, regex, keys, handler });
};

export const match = (method, path) => {
    for (const r of table) {
        if (r.method !== method) continue;
        const m = r.regex.exec(path);
        if (m) return { handler: r.handler, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
    }
    return null;
};

// Raw (non-JSON-envelope) response, e.g. a file download.
export const raw = (data, headers = {}) => ({ __raw: true, data, headers });
