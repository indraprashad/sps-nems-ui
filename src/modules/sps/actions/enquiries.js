import { audit } from '../lib/audit';
import { nowIso, newReference, uid, ValidationError } from '../lib/utils';
import { applyAutoCountries, validateEnquiry } from '../lib/enquiryRules';
import { can } from '../lib/permissions';

export const EDITABLE_FIELDS = [
  'originId', 'sourceId', 'categoryId', 'subcategoryId', 'relatedId', 'entity', 'countryRaisingId',
  'countryReceivingId', 'date', 'channelId', 'notificationNo', 'wtoNepId', 'verificationId',
  'classificationId', 'summary', 'notificationFiles', 'supportingFiles',
];
const ACTION_FIELDS = ['actionTypeId', 'actionById', 'competentAuthorityId', 'actionDate', 'actionSummary'];

export function emptyEnquiry(db) {
  const internal = db.masters.find((m) => m.type === 'classification' && m.code === 'INTERNAL');
  const e = { notificationFiles: [], supportingFiles: [], classificationId: internal?.id || '' };
  [...EDITABLE_FIELDS, ...ACTION_FIELDS].forEach((k) => { if (!(k in e)) e[k] = ''; });
  return e;
}

const pick = (src, keys) => Object.fromEntries(keys.map((k) => [k, src[k] ?? '']));
const need = (actor, p) => { if (!can(actor, p)) throw new Error('You do not have permission for this action.'); };

/** Draft = pre-registration state; system receipt time captured on first save (FRD BL13, BL19). */
export function saveDraft(db, actor, id, data) {
  need(actor, 'enquiry.create');
  if (!data.originId) throw new ValidationError({ originId: 'Choose an origin before saving a draft' });
  const values = pick(applyAutoCountries(db, data), [...EDITABLE_FIELDS, ...ACTION_FIELDS]);
  let e = id && db.enquiries.find((x) => x.id === id);
  if (e && e.status !== 'DRAFT') throw new Error('Only drafts can be saved as draft.');
  if (!e) {
    e = {
      id: uid('e'), ref: null, status: 'DRAFT', archived: false, createdBy: actor.id, receivedAt: nowIso(),
      registeredAt: null, registeredBy: null, closedAt: null, closedBy: null, closureReasonId: '', closureNote: '',
      closedWithoutResponse: false, reopenCount: 0, reopenedAt: null, reopenHistory: [], versions: [],
      migrated: false, sourceFileRef: '',
    };
    db.enquiries.push(e);
    audit(db, actor, 'DRAFT_CREATED', 'enquiry', e.id);
  } else {
    audit(db, actor, 'DRAFT_UPDATED', 'enquiry', e.id);
  }
  Object.assign(e, values, { updatedAt: nowIso(), draftUpdatedBy: actor.id });
  return e.id;
}

/** Registration: validate, reference, Open, optional initial action → follow-up #1 (FRD BL7, BL14). */
export function registerEnquiry(db, actor, id, data) {
  need(actor, 'enquiry.create');
  const values = applyAutoCountries(db, data);
  const errors = validateEnquiry(db, values);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const draftId = saveDraft(db, actor, id, values);
  const e = db.enquiries.find((x) => x.id === draftId);
  let ref;
  do ref = newReference(); while (db.enquiries.some((x) => x.ref === ref));
  Object.assign(e, { ref, status: 'OPEN', registeredAt: nowIso(), registeredBy: actor.id });
  if (values.actionTypeId) {
    db.followUps.push({
      id: uid('f'), fuNo: `${ref}-FU1`, enquiryId: e.id, actionTypeId: values.actionTypeId,
      actionById: values.actionById, competentAuthorityId: values.competentAuthorityId, date: values.actionDate,
      summary: values.actionSummary,
      // Documents attached at registration also belong to follow-up #1 (FRD 5.3.4 BR-1 BL7).
      files: (values.supportingFiles || []).map((f) => ({ ...f })), createdBy: actor.id, createdAt: nowIso(), correctsId: null,
      correctionReason: '', supersededById: null, linkedToId: null, linkHistory: [], atRegistration: true,
    });
  }
  audit(db, actor, 'ENQUIRY_REGISTERED', 'enquiry', `${ref} (Open)`);
  return e.id;
}

const show = (v) => (Array.isArray(v) ? v.map((f) => f.name).join(', ') || '—' : v || '—');

/** Changes to a registered enquiry become a new version with a mandatory reason (FRD BL22, BL23). */
export function updateRegistered(db, actor, id, data, reason) {
  need(actor, 'enquiry.edit');
  const e = db.enquiries.find((x) => x.id === id);
  if (e.status !== 'OPEN') throw new Error('Closed and archived records are read-only until a reopening is approved.');
  if (!reason?.trim()) throw new ValidationError({ reason: 'A reason is required' }, 'Enter a reason for the change');
  const values = applyAutoCountries(db, { ...e, ...data });
  const errors = validateEnquiry(db, values);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const changes = EDITABLE_FIELDS
    .filter((k) => JSON.stringify(e[k] ?? '') !== JSON.stringify(values[k] ?? ''))
    .map((k) => ({ field: k, before: show(e[k]), after: show(values[k]), beforeRaw: e[k], afterRaw: values[k] }));
  if (!changes.length) throw new Error('No changes to save.');
  e.versions.push({ no: e.versions.length + 2, at: nowIso(), by: actor.id, reason: reason.trim(), changes });
  EDITABLE_FIELDS.forEach((k) => { e[k] = values[k]; });
  e.updatedAt = nowIso();
  audit(db, actor, 'ENQUIRY_UPDATED', 'enquiry', `${e.ref} v${e.versions.length + 1}: ${reason}`,
    Object.fromEntries(changes.map((c) => [c.field, c.before])), Object.fromEntries(changes.map((c) => [c.field, c.after])));
}
