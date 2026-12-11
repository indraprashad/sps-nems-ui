import { route, raw, MockError } from '../router';
import { db, blobs, save } from '../db';
import { newId } from '../seed/rng';
import { evidenceOut } from '../lib/serialize';

// Photos are kept as in-memory Blobs; after a reload the record survives but
// the image falls back to a placeholder.
export const storeUpload = (file, id, assessmentId = null, itemId = null) => {
    const existing = id && db.evidence.find(e => e.id === id);
    if (existing) return existing;
    const ev = {
        id: id || newId(), assessment_id: assessmentId, checklist_item_id: itemId,
        mime_type: file?.type || 'image/jpeg', file_size_kb: Math.round((file?.size ?? 0) / 1024),
        captured_at: new Date().toISOString(),
    };
    if (file instanceof Blob) blobs.set(ev.id, file);
    db.evidence.push(ev);
    save();
    return ev;
};

const placeholder = (label) => new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
<rect width="640" height="420" fill="#E7EFE9"/><rect x="20" y="20" width="600" height="380" rx="16" fill="none" stroke="#1A6B58" stroke-width="3" stroke-dasharray="10 8"/>
<text x="320" y="200" font-family="sans-serif" font-size="26" fill="#10463A" text-anchor="middle">Evidence photo (demo)</text>
<text x="320" y="240" font-family="monospace" font-size="16" fill="#1A6B58" text-anchor="middle">${label}</text></svg>`], { type: 'image/svg+xml' });

route('POST', '/evidence', ({ body }) => evidenceOut(storeUpload(body.get('file'), body.get('id'))));

route('POST', '/assessments/:id/evidence', ({ params, body }) => {
    const ev = storeUpload(body.get('file'), null, params.id, body.get('checklist_item_id'));
    return evidenceOut(ev);
});

route('GET', '/assessments/:id/evidence', ({ params }) => {
    const a = db.assessments.find(x => x.id === params.id);
    const ids = new Set([...(a?.general_evidence_ids ?? []), ...(a?.responses ?? []).flatMap(r => r.evidence_ids ?? [])]);
    const items = db.evidence.filter(e => ids.has(e.id) || e.assessment_id === params.id).map(evidenceOut);
    return { items, total: items.length };
});

route('PUT', '/evidence/:id', ({ params, body }) => {
    const ev = db.evidence.find(e => e.id === params.id);
    if (!ev) throw new MockError(404, 'Evidence not found');
    const file = body.get('file');
    if (file instanceof Blob) blobs.set(ev.id, file);
    ev.captured_at = new Date().toISOString();
    save();
    return evidenceOut(ev);
});

route('DELETE', '/evidence/:id', ({ params }) => {
    db.evidence = db.evidence.filter(e => e.id !== params.id);
    db.assessments.forEach(a => {
        a.general_evidence_ids = (a.general_evidence_ids ?? []).filter(id => id !== params.id);
        a.responses.forEach(r => { r.evidence_ids = (r.evidence_ids ?? []).filter(id => id !== params.id); });
    });
    blobs.delete(params.id);
    save();
    return null;
});

route('GET', '/evidence/:id/file', ({ params }) =>
    raw(blobs.get(params.id) ?? placeholder(params.id.slice(0, 8)), { 'content-type': 'image/svg+xml' }));
