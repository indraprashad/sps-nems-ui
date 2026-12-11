import { resolveFarmFilterParams } from './apiOfflineListConfig.js';
import { matchesFilters } from './offlineListQuery.js';

// employee_id is intentionally undeclared: AssessmentSummary (the shape of each
// record here) carries no employee-id field at all, so it can't be filtered on
// client-side — this mirrors the fact that it's simply absent from the data,
// not a deliberate restriction.
const ASSESSMENT_FILTERS = {
    sync_status: { path: 'sync_status', matchType: 'exact' },
    assessment_type: { path: 'assessment_type', matchType: 'exact' },
    inspector_id: { path: 'inspector_id', matchType: 'exact' },
    application_no: { path: 'farm.application_no', matchType: 'partial' },
    location_name: { path: 'farm.location_name', matchType: 'partial' },
    owner_name: { path: 'farm.profile.owner_name', matchType: 'partial' },
    farmer_cid: { path: 'farm.farmer_cid', matchType: 'partial' },
    'location.dzongkhag': { path: 'farm.location.dzongkhag', matchType: 'exact' },
    'location.gewog': { path: 'farm.location.gewog', matchType: 'exact' },
    'location.village': { path: 'farm.location.village', matchType: 'exact' },
};

// Client-side equivalent of GET /assessments/grouped-by-farm, computed from the
// full flat /assessments dataset already synced by prefetchDataset — this lets
// offline reads serve any filter/page combo correctly instead of only the
// handful of combos that happened to be pre-warmed.
export const computeGroupedByFarm = async (assessmentRecords, params = {}) => {
    const resolved = await resolveFarmFilterParams(params);
    const page = Number(resolved.page || 1);
    const limit = Number(resolved.limit || resolved.per_page || 10);

    const filtered = assessmentRecords.filter(record => matchesFilters(record, ASSESSMENT_FILTERS, resolved));

    const byFarm = new Map();
    for (const assessment of filtered) {
        if (!byFarm.has(assessment.farm_id)) byFarm.set(assessment.farm_id, []);
        byFarm.get(assessment.farm_id).push(assessment);
    }

    const groups = Array.from(byFarm.entries()).map(([farm_id, assessments]) => {
        const sorted = [...assessments].sort((a, b) => new Date(b.assessed_at) - new Date(a.assessed_at));
        return {
            farm_id,
            farm: sorted[0]?.farm,
            assessment_count: sorted.length,
            latest_assessed_at: sorted[0]?.assessed_at ?? null,
            assessments: sorted,
        };
    }).sort((a, b) => new Date(b.latest_assessed_at ?? 0) - new Date(a.latest_assessed_at ?? 0));

    const start = (page - 1) * limit;
    return { items: groups.slice(start, start + limit), total: groups.length, page, limit };
};
