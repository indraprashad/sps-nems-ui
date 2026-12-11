import { newId } from '../seed/rng';
import { APPLICABLE_FOR_FARM } from '../seed/checklist';
import { scoreAssessment, isNcScore } from './scoring';

export const itemsFor = (db, farmType) => {
    const applicable = APPLICABLE_FOR_FARM[farmType];
    return db.items.filter(it => it.is_active && (!applicable || it.applicable_to === 'all' || it.applicable_to === applicable));
};

export const itemsById = (db) => Object.fromEntries(db.items.map(it => [it.item_id, it]));

const refFor = (db, at) => {
    const year = String(at).slice(0, 4);
    const n = db.assessments.filter(a => a.reference_no?.includes(`/${year}/`)).length + 1;
    return `NABAS/${year}/${String(n).padStart(4, '0')}`;
};

export const normaliseResponses = (responses = []) => responses.map(r => ({
    id: r.id ?? newId(),
    checklist_item_id: r.checklist_item_id,
    score: r.score === '' || r.score === undefined ? null : (r.score === null ? null : Number(r.score)),
    observation: r.observation ?? null,
    evidence_ids: r.evidence_ids ?? [],
}));

export const createAssessmentRecord = (db, payload, { farmId, inspector, syncStatus = 'synced', parentId = null, type }) => {
    const assessedAt = payload.assessed_at || new Date().toISOString();
    const a = {
        id: newId(),
        reference_no: null,
        farm_id: farmId,
        assessment_type: type ?? payload.assessment_type ?? 'planned',
        inspector_id: inspector?.id ?? null,
        inspector_office: payload.inspector_office ?? inspector?.office ?? null,
        checklist_version: payload.checklist_version ?? '1.0',
        assessed_at: assessedAt,
        gps_latitude: payload.gps_latitude != null ? String(payload.gps_latitude) : null,
        gps_longitude: payload.gps_longitude != null ? String(payload.gps_longitude) : null,
        animals_present: payload.animals_present ?? null,
        sync_status: syncStatus,
        device_id: payload.device_id ?? null,
        parent_assessment_id: parentId ?? payload.parent_assessment_id ?? null,
        overall_observation: payload.overall_observation ?? null,
        ppfrs_pushed_at: null,
        ppfrs_push_status: null,
        nc_notified_at: null,
        created_at: new Date().toISOString(),
        responses: normaliseResponses(payload.responses),
        general_evidence_ids: payload.general_evidence_ids ?? [],
        result: null,
    };
    db.assessments.unshift(a);
    if (syncStatus === 'synced') finalizeAssessment(db, a);
    return a;
};

// Scores a submitted assessment, raises NCs for low items and, for a
// follow-up, closes the parent's NCs whose item now scores above the threshold.
export const finalizeAssessment = (db, a) => {
    a.sync_status = 'synced';
    a.reference_no ||= refFor(db, a.assessed_at);
    a.ppfrs_push_status ||= 'pending';
    const result = scoreAssessment(a.responses, itemsById(db), db.scoringConfig);
    a.result = { ...result, nc_items: undefined };
    a.result.scores = Object.entries(result.domain_scores).map(([domain, score]) => ({
        id: newId(), domain, domain_score: score, overall_score: null,
        performance_band: result.performance_band,
        compliance_percentage: null, compliance_level: null,
    }));

    const byItem = itemsById(db);
    db.ncs = db.ncs.filter(nc => nc.assessment_id !== a.id);
    result.nc_items.forEach(r => db.ncs.push({
        id: newId(),
        assessment_id: a.id,
        checklist_item_id: r.checklist_item_id,
        score_at_identification: Number(r.score),
        nc_description: byItem[r.checklist_item_id]?.scoring_guide?.find(g => g.score === Number(r.score))?.nc_action_required
            ?? `Item ${r.checklist_item_id} scored ${r.score}.`,
        status: 'active',
        follow_up_assessment_id: null,
        identified_at: a.assessed_at,
        closed_at: null,
        focal_officer_notified: false,
    }));

    if (a.parent_assessment_id) {
        const scoreByItem = Object.fromEntries(a.responses.map(r => [r.checklist_item_id, r.score]));
        db.ncs.forEach(nc => {
            if (nc.assessment_id !== a.parent_assessment_id || nc.status !== 'active') return;
            const s = scoreByItem[nc.checklist_item_id];
            if (s !== undefined && s !== null && !isNcScore(s)) {
                nc.status = 'closed';
                nc.closed_at = a.assessed_at;
                nc.follow_up_assessment_id = a.id;
            }
        });
    }
    return a;
};

export const scoringSummary = (db, a) => {
    const r = a.result;
    if (!r) return null;
    const ncs = db.ncs.filter(nc => nc.assessment_id === a.id);
    return {
        overall_score: r.overall_score,
        performance_band: r.performance_band,
        risk_category: r.risk_category,
        compliance_status: r.compliance_status,
        compliance_percentage: r.compliance_percentage,
        compliance_level: r.compliance_level,
        nc_count: ncs.length,
        nc_closed_count: ncs.filter(n => n.status === 'closed').length,
        domain_scores: r.domain_scores,
    };
};
