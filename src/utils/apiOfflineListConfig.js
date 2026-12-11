import { getCachedResponse } from "./offlineDb.js";

export const PREFETCHABLE_LIST_ENDPOINTS = ['/farms', '/assessments'];

// employee_id/is_active are intentionally undeclared: the live backend doesn't
// filter /farms by employee_id at all (silent no-op online), and is_active is
// a client-only post-filter — declaring either here would make offline MORE
// restrictive than online instead of matching it.
export const LIST_QUERY_CONFIG = {
    '/farms': {
        searchFields: [
            'application_no', 'farmer_cid',
            'profile.owner_name', 'profile.owner_cid',
            'location.dzongkhag', 'location.gewog', 'location.village', 'location_name',
        ],
        filters: {
            registration_status: { path: 'profile.registration_status', matchType: 'exact' },
            farm_type: { path: 'farm_type', matchType: 'exact' },
            assessment_year_status: { path: 'assessment_year_status', matchType: 'exact' },
            farmer_cid: { path: 'farmer_cid', matchType: 'partial' },
            'location.dzongkhag': { path: 'location.dzongkhag', matchType: 'exact' },
            'location.gewog': { path: 'location.gewog', matchType: 'exact' },
            'location.village': { path: 'location.village', matchType: 'exact' },
        },
    },
};

export const resolveFarmFilterParams = async (params) => {
    if (!params.dzongkhag_id && !params.gewog_id && !params.village_id) return params;
    const resolved = { ...params };

    if (resolved.village_id && resolved.gewog_id) {
        const villagesRes = await getCachedResponse(`/address/gewogs/${resolved.gewog_id}/villages`, null);
        const match = (villagesRes?.data ?? []).find(v => String(v.id) === String(resolved.village_id));
        resolved['location.village'] = match?.name ?? '__no_match__';
        delete resolved.village_id;
    }

    if (resolved.gewog_id && resolved.dzongkhag_id) {
        const gewogsRes = await getCachedResponse(`/address/dzongkhags/${resolved.dzongkhag_id}/gewogs`, null);
        const match = (gewogsRes?.data ?? []).find(g => String(g.id) === String(resolved.gewog_id));
        resolved['location.gewog'] = match?.name ?? '__no_match__';
        delete resolved.gewog_id;
    }

    if (resolved.dzongkhag_id) {
        const dzongkhagsRes = await getCachedResponse('/address/dzongkhags', null);
        const match = (dzongkhagsRes?.data ?? []).find(d => String(d.id) === String(resolved.dzongkhag_id));
        resolved['location.dzongkhag'] = match?.name ?? '__no_match__';
        delete resolved.dzongkhag_id;
    }

    return resolved;
};
