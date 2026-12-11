import { route, MockError } from '../router';
import { db, save } from '../db';
import { assessmentSummary, assessmentDetail, farmOut, paginate, includesCI } from '../lib/serialize';
import { createAssessmentRecord, finalizeAssessment, normaliseResponses, scoringSummary } from '../lib/assessmentOps';
import { audit } from '../lib/session';
import { storeUpload } from './evidence';

const farmOf = (a) => db.farms.find(f => f.id === a.farm_id);

const filterAssessments = (q, user) => db.assessments.filter(a => {
    const farm = farmOf(a);
    const inspectorId = q.inspector_id === 'me' ? user?.id : q.inspector_id;
    const inspector = db.users.find(u => u.id === a.inspector_id);
    // Drafts are private to their inspector (admins see all).
    if (a.sync_status === 'draft' && user?.role !== 'admin' && a.inspector_id !== user?.id) return false;
    return (!q.farm_id || a.farm_id === q.farm_id)
        && (!inspectorId || a.inspector_id === inspectorId)
        && (!q.assessment_type || a.assessment_type === q.assessment_type)
        && (!q.sync_status || a.sync_status === q.sync_status)
        && (!q.reference_no || includesCI(a.reference_no, q.reference_no))
        && (!q.application_no || includesCI(farm?.application_no, q.application_no))
        && (!q.location_name || includesCI(farm?.location_name, q.location_name))
        && (!q.owner_name || includesCI(farm?.profile?.owner_name, q.owner_name))
        && (!q.employee_id || includesCI(inspector?.employee_id, q.employee_id))
        && (!q.farmer_cid || includesCI(farm?.farmer_cid, q.farmer_cid))
        && (!q.dzongkhag_id || farm?.dzongkhag_id === q.dzongkhag_id)
        && (!q.gewog_id || farm?.gewog_id === q.gewog_id)
        && (!q.village_id || farm?.village_id === q.village_id);
});

const findAssessment = (id) => {
    const a = db.assessments.find(x => x.id === id);
    if (!a) throw new MockError(404, 'Assessment not found');
    return a;
};

route('GET', '/assessments', ({ query, user }) =>
    paginate(filterAssessments(query, user).map(a => assessmentSummary(db, a)), query));

route('GET', '/assessments/grouped-by-farm', ({ query, user }) => {
    const groups = new Map();
    filterAssessments(query, user).forEach(a => {
        if (!groups.has(a.farm_id)) groups.set(a.farm_id, []);
        groups.get(a.farm_id).push(a);
    });
    const items = [...groups.entries()].map(([farmId, list]) => {
        const farm = db.farms.find(f => f.id === farmId);
        return {
            farm_id: farmId, farm: farm ? farmOut(db, farm) : null,
            assessment_count: list.length, latest_assessed_at: list[0].assessed_at,
            assessments: list.map(a => assessmentSummary(db, a)),
        };
    });
    return paginate(items, query);
});

route('GET', '/assessments/:id', ({ params }) => assessmentDetail(db, findAssessment(params.id)));

route('POST', '/assessments', ({ body, user }) => {
    if (!db.farms.some(f => f.id === body.farm_id)) throw new MockError(404, 'Farm not found');
    const a = createAssessmentRecord(db, body, { farmId: body.farm_id, inspector: user, syncStatus: body.sync_status ?? 'draft' });
    audit('ASSESSMENT_CREATED', user, { assessment_id: a.id });
    save();
    return assessmentDetail(db, a);
});

// Multipart: `data` (JSON payload incl. farm_id), `files[]`, `checklist_item_ids[]`.
route('POST', '/assessments/with-evidence', ({ body, user }) => {
    const payload = JSON.parse(body.get('data'));
    const files = body.getAll('files');
    const itemIds = body.getAll('checklist_item_ids');
    const a = createAssessmentRecord(db, payload, { farmId: payload.farm_id, inspector: user, syncStatus: 'draft' });
    files.forEach((file, i) => {
        const ev = storeUpload(file, null, a.id, itemIds[i] || null);
        const resp = a.responses.find(r => r.checklist_item_id === itemIds[i]);
        if (resp) resp.evidence_ids.push(ev.id); else a.general_evidence_ids.push(ev.id);
    });
    finalizeAssessment(db, a);
    audit('ASSESSMENT_CREATED', user, { assessment_id: a.id });
    save();
    return assessmentDetail(db, a);
});

route('PATCH', '/assessments/:id', ({ params, body, user }) => {
    const a = findAssessment(params.id);
    const { responses, ...rest } = body ?? {};
    Object.assign(a, rest);
    if (responses) a.responses = normaliseResponses(responses);
    if (a.sync_status === 'synced') finalizeAssessment(db, a);
    audit('ASSESSMENT_UPDATED', user, { assessment_id: a.id });
    save();
    return assessmentDetail(db, a);
});

route('DELETE', '/assessments/:id', ({ params, user }) => {
    const a = findAssessment(params.id);
    if (!['draft', 'queued'].includes(a.sync_status)) throw new MockError(400, 'Only drafts can be deleted');
    db.assessments = db.assessments.filter(x => x.id !== a.id);
    audit('ASSESSMENT_DELETED', user, { assessment_id: a.id });
    save();
    return null;
});

route('POST', '/assessments/:id/submit', ({ params, user }) => {
    const a = finalizeAssessment(db, findAssessment(params.id));
    audit('SCORE_CALCULATED', user, { assessment_id: a.id, overall_score: a.result.overall_score });
    save();
    return { assessment: assessmentDetail(db, a), scoring_summary: scoringSummary(db, a) };
});

route('POST', '/assessments/:id/follow-up', ({ params, body, user }) => {
    const parent = findAssessment(params.id);
    const a = createAssessmentRecord(db, body, { farmId: parent.farm_id, inspector: user, parentId: parent.id, type: 'follow_up' });
    audit('FOLLOW_UP_CREATED', user, { assessment_id: a.id, parent_id: parent.id });
    save();
    return assessmentDetail(db, a);
});

const notify = ({ params }) => {
    const a = findAssessment(params.id);
    const active = db.ncs.filter(n => n.assessment_id === a.id && n.status === 'active');
    active.forEach(n => { n.focal_officer_notified = true; });
    a.nc_notified_at = new Date().toISOString();
    save();
    return { notified_count: active.length ? 2 : 0, active_nc_count: active.length };
};
route('POST', '/assessments/:id/notify-nc', notify);
route('POST', '/assessments/:id/notify-inspectors', notify);

route('POST', '/assessments/:id/push-to-ppfrs', ({ params }) => {
    const a = findAssessment(params.id);
    a.ppfrs_push_status = 'success';
    a.ppfrs_pushed_at = new Date().toISOString();
    save();
    return {
        ppfrs_push_status: a.ppfrs_push_status, ppfrs_pushed_at: a.ppfrs_pushed_at, nc_notified_at: a.nc_notified_at,
        non_compliance_count: db.ncs.filter(n => n.assessment_id === a.id).length,
    };
});
