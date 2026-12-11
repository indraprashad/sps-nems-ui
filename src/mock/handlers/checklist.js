import { route, MockError } from '../router';
import { db, save } from '../db';
import { audit } from '../lib/session';
import { APPLICABLE_FOR_FARM } from '../seed/checklist';

// Registered before handlers/assessments.js so these fixed paths win over
// `/assessments/:id`.
const activeDomains = () => db.domains.filter(d => d.is_active).sort((a, b) => a.sort_order - b.sort_order);
const usage = (itemId) => db.assessments.filter(a => a.responses.some(r => r.checklist_item_id === itemId)).length;
const adminOut = (it) => ({ ...it, usage_count: usage(it.item_id) });

const findItem = (id) => {
    const it = db.items.find(i => i.item_id === id);
    if (!it) throw new MockError(404, 'Checklist item not found');
    return it;
};

route('GET', '/assessments/checklist', ({ query }) => {
    const applicable = APPLICABLE_FOR_FARM[query.farm_type];
    const domains = activeDomains().map(d => ({
        domain: d.code,
        domain_label: d.display_label,
        items: db.items
            .filter(it => it.domain === d.code && it.is_active && (!applicable || it.applicable_to === 'all' || it.applicable_to === applicable))
            .sort((a, b) => a.sequence_order - b.sequence_order)
            .map(it => { const out = { ...it }; delete out.is_active; return out; }),
    })).filter(d => d.items.length);
    return { version: query.version || '1.0', total_items: domains.reduce((n, d) => n + d.items.length, 0), domains };
});

route('POST', '/assessments/checklist', ({ body, user }) => {
    const domain = db.domains.find(d => d.code === body.domain);
    if (!domain) throw new MockError(400, 'Unknown domain');
    const siblings = db.items.filter(i => i.domain === domain.code);
    const item = {
        item_id: `${domain.item_id_prefix}-${String(siblings.length + 1).padStart(2, '0')}`,
        version: '1.0', domain: domain.code, sequence_order: siblings.length + 1,
        question_text: body.question_text, helper_text: body.helper_text ?? null,
        applicable_to: body.applicable_to ?? 'all', is_critical: !!body.is_critical,
        scoring_guide: body.scoring_guide ?? [], is_active: true,
    };
    db.items.push(item);
    audit('CHECKLIST_ITEM_CREATED', user, { item_id: item.item_id });
    save();
    return adminOut(item);
});

route('GET', '/assessments/checklist/:id', ({ params }) => adminOut(findItem(params.id)));

route('PUT', '/assessments/checklist/:id', ({ params, body, user }) => {
    const it = Object.assign(findItem(params.id), body);
    audit('CHECKLIST_ITEM_UPDATED', user, { item_id: it.item_id });
    save();
    return adminOut(it);
});

route('DELETE', '/assessments/checklist/:id', ({ params, user }) => {
    const it = findItem(params.id);
    if (usage(it.item_id)) it.is_active = false;
    else db.items = db.items.filter(i => i !== it);
    audit('CHECKLIST_ITEM_DELETED', user, { item_id: it.item_id });
    save();
    return null;
});

route('PATCH', '/assessments/checklist/:id/critical', ({ params, body }) => {
    const it = findItem(params.id);
    it.is_critical = !!body.is_critical;
    save();
    return { item_id: it.item_id, version: it.version, question_text: it.question_text, is_critical: it.is_critical };
});

route('PATCH', '/assessments/checklist/:id/guide/:score', ({ params, body, user }) => {
    const it = findItem(params.id);
    const g = it.scoring_guide.find(x => String(x.score) === params.score);
    if (g) Object.assign(g, Object.fromEntries(Object.entries(body ?? {}).filter(([, v]) => v !== undefined)));
    audit('SCORING_GUIDE_UPDATED', user, { item_id: it.item_id, score: params.score });
    save();
    return adminOut(it);
});

const domainOut = (d) => ({ ...d, item_count: db.items.filter(i => i.domain === d.code && i.is_active).length });

route('GET', '/assessments/domains', () => [...db.domains].sort((a, b) => a.sort_order - b.sort_order).map(domainOut));

route('POST', '/assessments/domains', ({ body, user }) => {
    const label = String(body.display_label ?? '').trim();
    const code = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (!code || db.domains.some(d => d.code === code)) throw new MockError(409, 'Domain already exists');
    const prefix = label.split(/\s+/).map(w => w[0]).join('').slice(0, 3).toUpperCase();
    const d = { code, display_label: label, item_id_prefix: prefix, sort_order: db.domains.length + 1, is_active: true };
    db.domains.push(d);
    audit('CHECKLIST_DOMAIN_CREATED', user, { code });
    save();
    return domainOut(d);
});

route('PUT', '/assessments/domains/:code', ({ params, body, user }) => {
    const d = db.domains.find(x => x.code === params.code);
    if (!d) throw new MockError(404, 'Domain not found');
    Object.entries(body ?? {}).forEach(([k, v]) => { if (v !== null && v !== undefined) d[k] = v; });
    audit('CHECKLIST_DOMAIN_UPDATED', user, { code: d.code });
    save();
    return domainOut(d);
});

route('DELETE', '/assessments/domains/:code', ({ params, user }) => {
    if (db.items.some(i => i.domain === params.code && i.is_active)) throw new MockError(400, 'Remove or move the domain\'s items first');
    db.domains = db.domains.filter(d => d.code !== params.code);
    audit('CHECKLIST_DOMAIN_DELETED', user, { code: params.code });
    save();
    return null;
});

route('GET', '/assessments/scoring-config', () => db.scoringConfig);

route('PUT', '/assessments/scoring-config', ({ body }) => {
    const now = new Date().toISOString();
    db.scoringConfig = (body?.bands ?? []).map(b => ({
        band: b.band, min_score: Number(b.min_score).toFixed(2), max_score: Number(b.max_score).toFixed(2),
        ui_color_hex: b.ui_color_hex, effective_from: now, effective_to: null,
    }));
    save();
    return db.scoringConfig;
});
