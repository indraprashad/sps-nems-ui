import { createRng } from './rng';
import { createAssessmentRecord, itemsFor } from '../lib/assessmentOps';

const OBSERVATIONS = [
    'Farm is generally well kept. Owner is keen to improve record keeping.',
    'Footbath was dry at the time of visit. Advised the owner to refill it daily.',
    'Carcass pit is too close to the shed. Advised relocation.',
    'Good biosecurity practices observed overall.',
    'Feed store needs rodent-proofing.',
];

const TYPES = ['planned', 'planned', 'planned', 'new_assessment', 'complaint', 'disease_outbreak'];

// Each farm's "quality" (0-1) sets how well it scores, so the dashboard and
// risk map show a spread of high/medium/low risk farms across dzongkhags.
const scoreFor = (rng, quality, critical) => {
    // Good farms (quality near 1) rarely score 0-1; weak farms often do.
    const roll = rng.next() * 0.45 + quality * 0.75 - (critical ? 0.05 : 0);
    if (roll > 0.85) return 3;
    if (roll > 0.42) return 2;
    if (roll > 0.25) return 1;
    return 0;
};

const isoDate = (y, m, d, h = 10) => new Date(Date.UTC(y, m - 1, d, h, 30)).toISOString();

export const seedAssessments = (db) => {
    const rng = createRng(42);
    const inspectors = db.users.filter(u => ['inspector', 'focal_officer', 'supervisor'].includes(u.role) && u.is_active);
    const registered = db.farms.filter(f => f.profile.registration_status !== 'non_registered');

    registered.forEach((farm, i) => {
        if (i % 9 === 8) return; // a few farms are never assessed
        const quality = rng.next();
        const items = itemsFor(db, farm.farm_type);
        const inspector = inspectors[i % inspectors.length];
        const year = i % 5 === 0 ? 2025 : 2026;
        const month = year === 2026 ? rng.int(1, 11) : rng.int(3, 12);
        const at = isoDate(year, month, rng.int(1, 27));
        const responses = items.map(it => ({
            checklist_item_id: it.item_id,
            score: rng.chance(0.05) ? null : scoreFor(rng, quality, it.is_critical),
            observation: null,
        })).map(r => (r.score === null ? { ...r, observation: 'Not applicable on this farm.' } : r));

        const parent = createAssessmentRecord(db, {
            assessed_at: at,
            assessment_type: rng.pick(TYPES),
            animals_present: farm.profile.total_animals,
            gps_latitude: farm.latitude, gps_longitude: farm.longitude,
            overall_observation: rng.pick(OBSERVATIONS),
            responses,
        }, { farmId: farm.id, inspector });
        parent.ppfrs_push_status = rng.chance(0.7) ? 'success' : 'pending';
        parent.ppfrs_pushed_at = parent.ppfrs_push_status === 'success' ? at : null;

        // About a third of farms with NCs already had a follow-up visit.
        const hasNc = db.ncs.some(nc => nc.assessment_id === parent.id);
        if (hasNc && rng.chance(0.35) && year === 2026 && month < 11) {
            const fuAt = isoDate(2026, month + 1, rng.int(1, 27));
            createAssessmentRecord(db, {
                assessed_at: fuAt,
                animals_present: farm.profile.total_animals,
                overall_observation: 'Follow-up visit to verify corrective actions.',
                responses: responses.map(r => (r.score !== null && r.score <= 1
                    ? { ...r, score: rng.chance(0.7) ? 2 : r.score } : r)),
            }, { farmId: farm.id, inspector, parentId: parent.id, type: 'follow_up' });
        }
    });

    // Two unsubmitted drafts for Sonam Tshering's "My Assessments".
    const sonam = db.users.find(u => u.username === 'sonam.tshering');
    registered.slice(0, 2).forEach((farm, i) => {
        const items = itemsFor(db, farm.farm_type);
        createAssessmentRecord(db, {
            assessed_at: isoDate(2026, 12, 8 + i),
            assessment_type: 'planned',
            responses: items.slice(0, 6).map(it => ({ checklist_item_id: it.item_id, score: 2 })),
        }, { farmId: farm.id, inspector: sonam, syncStatus: 'draft' });
    });

    db.assessments.sort((a, b) => String(b.assessed_at).localeCompare(String(a.assessed_at)));
};
