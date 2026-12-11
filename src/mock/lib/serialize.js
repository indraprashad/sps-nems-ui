import { itemsById } from './assessmentOps';

const THIS_YEAR = new Date().getFullYear();

export const paginate = (list, params = {}) => {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 10);
    return { items: list.slice((page - 1) * limit, page * limit), total: list.length, page, limit };
};

export const includesCI = (value, needle) =>
    !needle || String(value ?? '').toLowerCase().includes(String(needle).toLowerCase());

const submittedFor = (db, farmId) =>
    db.assessments.filter(a => a.farm_id === farmId && a.sync_status === 'synced');

export const farmOut = (db, f) => {
    const done = submittedFor(db, f.id);
    const latest = done[0];
    const lastYear = latest ? Number(String(latest.assessed_at).slice(0, 4)) : null;
    const doneIds = new Set(done.map(a => a.id));
    const hasActiveNc = db.ncs.some(nc => doneIds.has(nc.assessment_id) && nc.status === 'active');
    const { profile, ...rest } = f;
    return {
        ...rest,
        is_inspected: done.length > 0,
        is_assessed: done.length > 0,
        assessment_type: latest?.assessment_type ?? null,
        has_active_nc: hasActiveNc,
        last_assessed_year: lastYear,
        assessment_year_status: !lastYear ? 'not_assessed' : lastYear >= THIS_YEAR ? 'assessed' : 'routine',
        profile: { ...profile, last_assessed_year: lastYear },
    };
};

const farmById = (db, id) => db.farms.find(f => f.id === id);

const resultFields = (a) => ({
    compliance_status: a.result?.compliance_status ?? null,
    compliance_percentage: a.result?.compliance_percentage ?? null,
    compliance_level: a.result?.compliance_level ?? null,
});

export const assessmentSummary = (db, a) => {
    const farm = farmById(db, a.farm_id);
    const inspector = db.users.find(u => u.id === a.inspector_id);
    return {
        id: a.id, reference_no: a.reference_no, farm_id: a.farm_id,
        farm: farm ? farmOut(db, farm) : null,
        assessment_type: a.assessment_type, parent_assessment_id: a.parent_assessment_id,
        inspector_id: a.inspector_id, inspector_name: inspector?.full_name ?? null,
        inspector_office: a.inspector_office, checklist_version: a.checklist_version,
        assessed_at: a.assessed_at, sync_status: a.sync_status,
        ppfrs_push_status: a.ppfrs_push_status, nc_notified_at: a.nc_notified_at,
        created_at: a.created_at,
        ...resultFields(a),
    };
};

export const evidenceOut = (e) => ({
    id: e.id, assessment_id: e.assessment_id ?? null, checklist_item_id: e.checklist_item_id ?? null,
    media_type: 'photo', mime_type: e.mime_type ?? 'image/jpeg', file_size_kb: e.file_size_kb ?? 120,
    captured_at: e.captured_at, gps_latitude: null, gps_longitude: null,
    sync_status: 'uploaded', url: `/evidence/${e.id}/file`,
});

export const assessmentNcOut = (nc) => ({
    id: nc.id, checklist_item_id: nc.checklist_item_id, score_at_identification: nc.score_at_identification,
    nc_description: nc.nc_description, status: nc.status, follow_up_assessment_id: nc.follow_up_assessment_id,
    identified_at: nc.identified_at, closed_at: nc.closed_at, focal_officer_notified: nc.focal_officer_notified,
});

export const assessmentDetail = (db, a) => {
    const byItem = itemsById(db);
    const evidenceFor = (ids = []) => db.evidence.filter(e => ids.includes(e.id)).map(evidenceOut);
    return {
        ...assessmentSummary(db, a),
        gps_latitude: a.gps_latitude, gps_longitude: a.gps_longitude,
        animals_present: a.animals_present, device_id: a.device_id,
        has_follow_up: db.assessments.some(x => x.parent_assessment_id === a.id),
        overall_observation: a.overall_observation, ppfrs_pushed_at: a.ppfrs_pushed_at,
        overall_score: a.result?.overall_score ?? null,
        performance_band: a.result?.performance_band ?? null,
        risk_category: a.result?.risk_category ?? null,
        scores: a.result?.scores ?? [],
        responses: a.responses.map(r => ({
            id: r.id, checklist_item_id: r.checklist_item_id,
            question_text: byItem[r.checklist_item_id]?.question_text ?? null,
            domain: byItem[r.checklist_item_id]?.domain ?? 'other',
            score: r.score, observation: r.observation,
            is_nc: r.score !== null && r.score <= 1,
            evidence: evidenceFor(r.evidence_ids),
        })),
        non_compliances: db.ncs.filter(nc => nc.assessment_id === a.id).map(assessmentNcOut),
        general_evidence: evidenceFor(a.general_evidence_ids),
    };
};

export const ncOut = (db, nc) => {
    const a = db.assessments.find(x => x.id === nc.assessment_id);
    const farm = a && farmById(db, a.farm_id);
    const item = db.items.find(i => i.item_id === nc.checklist_item_id);
    const ageDays = Math.floor((Date.now() - new Date(nc.identified_at).getTime()) / 86400000);
    const overdue = nc.status === 'active' && ageDays > 30;
    return {
        ...assessmentNcOut(nc),
        assessment_id: nc.assessment_id,
        is_overdue: overdue, days_overdue: overdue ? ageDays - 30 : 0,
        farm_id: farm?.id ?? null,
        farm_label: farm ? `${farm.profile.owner_name} (${farm.farm_specification})` : null,
        application_no: farm?.application_no ?? null,
        owner_name: farm?.profile?.owner_name ?? null, owner_cid: farm?.profile?.owner_cid ?? null,
        farm_type: farm?.farm_type ?? null,
        dzongkhag_id: farm?.dzongkhag_id ?? null, dzongkhag_name: farm?.location?.dzongkhag ?? null,
        question_text: item?.question_text ?? null, item_domain: item?.domain ?? null,
        is_critical: item?.is_critical ?? null, assessed_at: a?.assessed_at ?? null,
    };
};
