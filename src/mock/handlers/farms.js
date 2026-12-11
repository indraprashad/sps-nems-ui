import { route, MockError } from '../router';
import { db, save } from '../db';
import { newId } from '../seed/rng';
import { DZONGKHAGS, dzongkhagById, gewogById, villageById } from '../seed/geo';
import { farmOut, paginate, includesCI, assessmentDetail } from '../lib/serialize';
import { createAssessmentRecord } from '../lib/assessmentOps';
import { audit } from '../lib/session';

const bool = (v) => (v === undefined || v === null || v === '' ? null : String(v) === 'true');

const filterFarms = (q) => db.farms.map(f => farmOut(db, f)).filter(f =>
    (!q.search || includesCI(f.profile.owner_name, q.search) || includesCI(f.application_no, q.search)
        || includesCI(f.farmer_cid, q.search) || includesCI(f.location_name, q.search))
    && (!q.dzongkhag_id || f.dzongkhag_id === q.dzongkhag_id)
    && (!q.gewog_id || f.gewog_id === q.gewog_id)
    && (!q.registration_status || f.profile.registration_status === q.registration_status)
    && (!q.farmer_cid || f.farmer_cid === q.farmer_cid)
    && (!q.farm_type || f.farm_type === q.farm_type)
    && (!q.state || f.state === q.state)
    && (bool(q.is_inspected) === null || f.is_inspected === bool(q.is_inspected))
    && (bool(q.is_assessed) === null || f.is_assessed === bool(q.is_assessed))
    && (bool(q.has_active_nc) === null || f.has_active_nc === bool(q.has_active_nc))
    && (!q.assessment_year_status || f.assessment_year_status === q.assessment_year_status));

const findFarm = (id) => {
    const f = db.farms.find(x => x.id === id);
    if (!f) throw new MockError(404, 'Farm not found');
    return f;
};

route('GET', '/farms', ({ query }) => paginate(filterFarms(query), query));

route('GET', '/farms/:id', ({ params }) => {
    const f = findFarm(params.id);
    return {
        ...farmOut(db, f),
        assessments: db.assessments.filter(a => a.farm_id === f.id).map(a => assessmentDetail(db, a)),
    };
});

route('GET', '/farms/:id/profile', ({ params }) => findFarm(params.id).profile);
const writeProfile = ({ params, body }) => {
    const f = findFarm(params.id);
    Object.assign(f.profile, body, { updated_at: new Date().toISOString() });
    save();
    return f.profile;
};
route('POST', '/farms/:id/profile', writeProfile);
route('PUT', '/farms/:id/profile', writeProfile);

route('POST', '/farms/non-registered', ({ body, user }) => {
    const dz = dzongkhagById(body.dzongkhag_id) ?? DZONGKHAGS[0];
    const gewog = gewogById(body.gewog_id);
    const village = villageById(body.village_id);
    const id = newId();
    const now = new Date().toISOString();
    const location = { dzongkhag: dz.name, gewog: gewog?.name ?? null, village: village?.name ?? null };
    const farm = {
        id, application_no: null, farm_type: body.farm_type, location,
        dzongkhag_id: dz.id, gewog_id: gewog?.id ?? null, village_id: village?.id ?? null,
        farm_registration_type: null, remark: null, deregistration_reason: null, is_draft: false,
        state: 'pending', de_register_status: 'pending', re_register_status: 'pending', update_status: 'pending',
        current_action: null, user_id: null, creator_id: user?.id ?? null, is_inspected: false,
        farmer_cid: body.owner_cid ?? null, farm_specification: null,
        latitude: body.latitude ?? null, longitude: body.longitude ?? null,
        location_name: body.location_name ?? null, registrar_approved_date: null, year_of_establishment: null,
        created_at: now, updated_at: now,
        profile: {
            id: newId(), farm_id: id, farm_category: body.farm_category ?? null, farm_specification: null,
            carrying_capacity: null, land_ownership_type: null, literacy_level: null, state: null,
            year_of_establishment: null, location_name: body.location_name ?? null,
            owner_name: body.owner_name ?? null, owner_cid: body.owner_cid ?? null, owner_contact: body.owner_contact ?? null,
            cid_verified: !!body.owner_cid, registration_status: 'non_registered', registration_date: null,
            deregistration_date: null, total_animals: body.total_animals ?? null, ppfrs_synced_at: null,
            created_at: now, updated_at: now,
        },
    };
    db.farms.unshift(farm);
    let assessmentId = null;
    if (body.assessment) {
        const a = createAssessmentRecord(db, body.assessment, { farmId: id, inspector: user });
        assessmentId = a.id;
        audit('ASSESSMENT_CREATED', user, { assessment_id: a.id });
    }
    save();
    return { farm: farmOut(db, farm), cid_verified: !!body.owner_cid, citizen_api_used: !!body.owner_cid, assessment_id: assessmentId };
});

// ---- Address ----
const plain = ({ id, name, code }) => ({ id, name, code });
route('GET', '/address/dzongkhags', () => DZONGKHAGS.map(plain));
route('GET', '/address/dzongkhags/:id', ({ params }) => plain(dzongkhagById(params.id) ?? DZONGKHAGS[0]));
route('GET', '/address/dzongkhags/:id/gewogs', ({ params }) => (dzongkhagById(params.id)?.gewogs ?? []).map(plain));
route('GET', '/address/dzongkhags/:id/thromdes', () => []);
route('GET', '/address/gewogs/:id/villages', ({ params }) => (gewogById(params.id)?.villages ?? []).map(v => ({ id: v.id, name: v.name })));
route('GET', '/address/thromdes/:id/villages', () => []);

// ---- Offline sync downloads ----
route('GET', '/sync/address', () => ({
    dzongkhags: DZONGKHAGS.map(d => ({ ...plain(d), gewogs: d.gewogs.map(g => ({ ...plain(g), villages: g.villages })), thromdes: [] })),
    server_time: new Date().toISOString(),
}));

route('GET', '/sync/farms', ({ query }) => {
    const ids = [].concat(query.dzongkhag_ids ?? []).flatMap(v => String(v).split(',')).filter(Boolean);
    const list = filterFarms({}).filter(f => !ids.length || ids.includes(f.dzongkhag_id)).map(f => {
        const latest = db.assessments.find(a => a.farm_id === f.id && a.sync_status === 'synced');
        return {
            ...f,
            latest_assessment: latest ? {
                id: latest.id, reference_no: latest.reference_no, assessment_type: latest.assessment_type,
                assessed_at: latest.assessed_at, ...latest.result, scores: undefined, domain_scores: undefined,
                open_nc_count: db.ncs.filter(n => n.assessment_id === latest.id && n.status === 'active').length,
            } : null,
        };
    });
    return { ...paginate(list, { ...query, limit: query.limit || 500 }), dzongkhag_ids: ids, removed_ids: [], server_time: new Date().toISOString() };
});
