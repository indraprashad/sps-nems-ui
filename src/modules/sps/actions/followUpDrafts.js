import { audit } from '../lib/audit';
import { nowIso, uid } from '../lib/utils';
import { can } from '../lib/permissions';

// Follow-up drafts (FRD 5.4.1 "Save as Draft"). Kept apart from the
// append-only follow-up history: one draft per user per enquiry, no
// validation, removed when the follow-up is submitted or discarded.
const need = (actor, p) => { if (!can(actor, p)) throw new Error('You do not have permission for this action.'); };

export const myFollowUpDraft = (db, me, enquiryId) =>
  (db.followUpDrafts ?? []).find((d) => d.enquiryId === enquiryId && d.userId === me?.id) ?? null;

export function saveFollowUpDraft(db, actor, enquiryId, data, auto = false) {
  need(actor, 'followup.add');
  const e = db.enquiries.find((x) => x.id === enquiryId);
  if (e?.status !== 'OPEN') throw new Error('Follow-up drafts can only be saved for Open enquiries.');
  db.followUpDrafts ??= [];
  let d = db.followUpDrafts.find((x) => x.enquiryId === enquiryId && x.userId === actor.id);
  if (!d) {
    d = { id: uid('fd'), enquiryId, userId: actor.id, createdAt: nowIso() };
    db.followUpDrafts.push(d);
  }
  Object.assign(d, { data: { ...data }, savedAt: nowIso() });
  audit(db, actor, 'FOLLOWUP_DRAFT_SAVED', 'enquiry', `${e.ref}${auto ? ' (saved automatically before sign-out)' : ''}`);
  return d.id;
}

export function discardFollowUpDraft(db, actor, enquiryId) {
  const e = db.enquiries.find((x) => x.id === enquiryId);
  const before = (db.followUpDrafts ?? []).length;
  db.followUpDrafts = (db.followUpDrafts ?? []).filter((x) => !(x.enquiryId === enquiryId && x.userId === actor.id));
  if (db.followUpDrafts.length !== before) audit(db, actor, 'FOLLOWUP_DRAFT_DISCARDED', 'enquiry', e?.ref ?? enquiryId);
}

// Called after a follow-up is submitted, so the draft does not linger.
export function clearFollowUpDraft(db, actor, enquiryId) {
  db.followUpDrafts = (db.followUpDrafts ?? []).filter((x) => !(x.enquiryId === enquiryId && x.userId === actor.id));
}
