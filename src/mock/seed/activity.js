import { createRng, stableId } from './rng';

// Notifications and audit-log history derived from the seeded assessments.
export const seedActivity = (db) => {
    const rng = createRng(99);
    const admin = db.users.find(u => u.role === 'admin');
    const farmById = Object.fromEntries(db.farms.map(f => [f.id, f]));
    const submitted = db.assessments.filter(a => a.sync_status === 'synced');

    submitted.slice(0, 14).forEach((a, i) => {
        const farm = farmById[a.farm_id];
        const owner = farm?.profile?.owner_name ?? 'a farm';
        const ncCount = db.ncs.filter(n => n.assessment_id === a.id).length;
        const event = ncCount ? 'NC_IDENTIFIED'
            : a.assessment_type === 'disease_outbreak' ? 'ASSESSMENT_OUTBREAK_CREATED' : 'ASSESSMENT_PLANNED_CREATED';
        const title = {
            NC_IDENTIFIED: `${ncCount} non-compliance${ncCount > 1 ? 's' : ''} identified`,
            ASSESSMENT_OUTBREAK_CREATED: 'Disease outbreak assessment recorded',
            ASSESSMENT_PLANNED_CREATED: 'Planned assessment recorded',
        }[event];
        db.notifications.push({
            id: stableId(`notif:${i}`),
            recipient_id: admin.id,
            event_type: event,
            entity_type: 'assessment',
            entity_id: a.id,
            assessment_id: a.id,
            title,
            body: `${a.reference_no} at ${owner}'s farm, ${farm?.location?.dzongkhag ?? ''}.`,
            is_read: i > 4,
            read_at: i > 4 ? a.assessed_at : null,
            created_at: a.assessed_at,
        });
    });

    const userEvents = ['LOGIN', 'LOGIN', 'LOGOUT', 'PASSWORD_CHANGED', 'USER_UPDATED'];
    let n = 0;
    submitted.slice(0, 40).forEach(a => {
        const actor = db.users.find(u => u.id === a.inspector_id) ?? admin;
        db.auditLogs.push({
            id: stableId(`audit:${n++}`), event_type: 'ASSESSMENT_CREATED', user_id: actor.id, username: actor.username,
            ip_address: `10.10.${rng.int(1, 40)}.${rng.int(2, 250)}`, device_id: null,
            details: { assessment_id: a.id, reference_no: a.reference_no }, created_at: a.created_at > a.assessed_at ? a.assessed_at : a.assessed_at,
        });
        db.auditLogs.push({
            id: stableId(`audit:${n++}`), event_type: 'SCORE_CALCULATED', user_id: actor.id, username: actor.username,
            ip_address: null, device_id: null,
            details: { assessment_id: a.id, overall_score: a.result?.overall_score }, created_at: a.assessed_at,
        });
    });
    db.users.forEach((u, i) => {
        for (let k = 0; k < 3; k++) {
            db.auditLogs.push({
                id: stableId(`audit:${n++}`), event_type: rng.pick(userEvents), user_id: u.id, username: u.username,
                ip_address: `10.10.${rng.int(1, 40)}.${rng.int(2, 250)}`, device_id: null,
                details: { note: 'demo' }, created_at: new Date(Date.UTC(2026, 10, 1 + i * 3 + k, 3 + k, 15)).toISOString(),
            });
        }
    });
    db.auditLogs.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
};
