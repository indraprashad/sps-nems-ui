import { route, MockError } from '../router';
import { db, save } from '../db';
import { ncOut, paginate } from '../lib/serialize';

// ---- Non-compliances ----
const bool = (v) => (v === undefined || v === null || v === '' ? null : String(v) === 'true');

const filterNcs = (q) => db.ncs.map(nc => ncOut(db, nc)).filter(nc =>
    (!q.status || nc.status === q.status)
    && (!q.dzongkhag_id || nc.dzongkhag_id === q.dzongkhag_id)
    && (!q.farm_id || nc.farm_id === q.farm_id)
    && (bool(q.is_overdue) === null || nc.is_overdue === bool(q.is_overdue))
    && (!q.farm_type || nc.farm_type === q.farm_type)
    && (!q.identified_from || nc.identified_at >= q.identified_from)
    && (!q.identified_to || nc.identified_at.slice(0, 10) <= q.identified_to));

route('GET', '/non-compliances', ({ query }) => {
    const groups = new Map();
    filterNcs(query).forEach(nc => {
        if (!groups.has(nc.farm_id)) groups.set(nc.farm_id, []);
        groups.get(nc.farm_id).push(nc);
    });
    const desc = String(query.sort_desc ?? 'true') !== 'false';
    const key = query.sort_by === 'identified_at' ? (g) => g.ncs[0].identified_at : (g) => g.max_days_overdue;
    const items = [...groups.values()].map(ncs => {
        const f = ncs[0];
        return {
            farm_id: f.farm_id, farm_label: f.farm_label, application_no: f.application_no,
            owner_name: f.owner_name, owner_cid: f.owner_cid, farm_type: f.farm_type,
            dzongkhag_id: f.dzongkhag_id, dzongkhag_name: f.dzongkhag_name,
            active_nc_count: ncs.filter(n => n.status === 'active').length,
            max_days_overdue: Math.max(0, ...ncs.map(n => n.days_overdue)),
            ncs,
        };
    }).sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0) * (desc ? -1 : 1));
    return paginate(items, query);
});

route('GET', '/non-compliances/:id', ({ params }) => {
    const nc = db.ncs.find(n => n.id === params.id);
    if (!nc) throw new MockError(404, 'Non-compliance not found');
    return ncOut(db, nc);
});

route('GET', '/farms/:id/non-compliances', ({ params, query }) =>
    paginate(filterNcs({ ...query, farm_id: params.id }), { limit: 100, ...query }));

// ---- Notifications ----
const notifOut = (n) => {
    const out = { ...n };
    delete out.recipient_id;
    return out;
};
const unread = () => db.notifications.filter(n => !n.is_read).length;

route('GET', '/notifications', ({ query }) => {
    const list = db.notifications
        .filter(n => (bool(query.is_read) === null || n.is_read === bool(query.is_read)) && (!query.event_type || n.event_type === query.event_type))
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
        .map(notifOut);
    return { ...paginate(list, query), unread_count: unread() };
});

route('GET', '/notifications/unread-count', () => ({ unread_count: unread() }));

route('POST', '/notifications/mark-all-read', () => {
    const now = new Date().toISOString();
    let marked = 0;
    db.notifications.forEach(n => { if (!n.is_read) { n.is_read = true; n.read_at = now; marked++; } });
    save();
    return { marked_count: marked };
});

route('PATCH', '/notifications/:id/read', ({ params }) => {
    const n = db.notifications.find(x => x.id === params.id);
    if (!n) throw new MockError(404, 'Notification not found');
    n.is_read = true;
    n.read_at ||= new Date().toISOString();
    save();
    return notifOut(n);
});

// ---- Audit logs ----
route('GET', '/audit-logs', ({ query }) => paginate(db.auditLogs.filter(l =>
    (!query.event_type || l.event_type === query.event_type)
    && (!query.user_id || l.user_id === query.user_id)
    && (!query.entity_id || JSON.stringify(l.details ?? {}).includes(query.entity_id))
    && (!query.date_from || l.created_at >= query.date_from)
    && (!query.date_to || l.created_at.slice(0, 10) <= query.date_to)), query));

// ---- PPFRS integration (inbound, not used by the UI) ----
['/integration/ppfrs/farms', '/integration/ppfrs/farms/:id/deregister', '/integration/ppfrs/farms/:id/ownership-change', '/integration/ppfrs/bulk-import']
    .forEach(p => route('POST', p, () => ({ status: 'success', message: 'Accepted (demo)', data: null })));

route('GET', '/health', () => ({ status: 'ok' }));
