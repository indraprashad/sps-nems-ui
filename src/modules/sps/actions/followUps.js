import { audit, alertManagersTpl, sendTemplate } from '../lib/audit';
import { nowIso, uid, ValidationError } from '../lib/utils';
import { hasResponseSent } from '../lib/enquiryRules';
import { codeOf } from '../lib/masters';
import { can } from '../lib/permissions';
import { clearFollowUpDraft } from './followUpDrafts';

const need = (actor, p) => { if (!can(actor, p)) throw new Error('You do not have permission for this action.'); };
const openEnquiry = (db, id) => {
  const e = db.enquiries.find((x) => x.id === id);
  if (e?.status !== 'OPEN') throw new Error('Follow-ups can only be added to registered enquiries with Open status.');
  return e;
};

function validate(db, d) {
  const f = {};
  if (!d.actionTypeId) f.actionTypeId = 'Action type is required';
  if (!d.actionById) f.actionById = 'Action Taken By is required';
  if (codeOf(db, d.actionById) === 'CA' && !d.competentAuthorityId) f.competentAuthorityId = 'Select the competent authority';
  if (!d.date) f.date = 'Action date is required';
  else if (new Date(d.date) > new Date()) f.date = 'Date cannot be in the future';
  if (!d.summary?.trim()) f.summary = 'Action / response summary is required';
  if (Object.keys(f).length) throw new ValidationError(f);
}

function linkOk(db, enquiryId, linkedToId) {
  if (!linkedToId) return;
  const t = db.followUps.find((x) => x.id === linkedToId);
  if (t?.enquiryId !== enquiryId) throw new Error('Links are limited to follow-ups of the same enquiry.');
}

/** Follow-ups are linked by enquiry reference, append-only (FRD 5.4.2 BL5, BL19, BL20). */
export function addFollowUp(db, actor, enquiryId, d, correctsId = null, correctionReason = '') {
  need(actor, 'followup.add');
  const e = openEnquiry(db, enquiryId);
  validate(db, d);
  linkOk(db, enquiryId, d.linkedToId);
  const no = db.followUps.filter((x) => x.enquiryId === enquiryId).length + 1;
  const fu = {
    id: uid('f'), fuNo: `${e.ref}-FU${no}`, enquiryId, actionTypeId: d.actionTypeId, actionById: d.actionById,
    competentAuthorityId: d.competentAuthorityId || '', date: d.date, summary: d.summary.trim(), files: d.files || [],
    createdBy: actor.id, createdAt: nowIso(), correctsId, correctionReason, supersededById: null,
    linkedToId: d.linkedToId || null,
    linkHistory: d.linkedToId ? [{ at: nowIso(), by: actor.id, to: d.linkedToId }] : [],
  };
  db.followUps.push(fu);
  if (!correctsId) clearFollowUpDraft(db, actor, enquiryId);
  audit(db, actor, correctsId ? 'FOLLOWUP_CORRECTED' : 'FOLLOWUP_ADDED', 'followup', `${fu.fuNo}${correctsId ? ` (corrects earlier entry: ${correctionReason})` : ''}`);
  return fu;
}

/** Correction = new version that references the original; both stay visible. */
export function correctFollowUp(db, actor, originalId, d, reason) {
  if (!reason?.trim()) throw new ValidationError({ reason: 'Reason is required' }, 'Enter the reason for the correction');
  const orig = db.followUps.find((x) => x.id === originalId);
  if (orig.supersededById) throw new Error('This entry has already been corrected.');
  const fu = addFollowUp(db, actor, orig.enquiryId, d, orig.id, reason.trim());
  orig.supersededById = fu.id;
}

export function changeLink(db, actor, fuId, linkedToId) {
  need(actor, 'followup.add');
  const fu = db.followUps.find((x) => x.id === fuId);
  openEnquiry(db, fu.enquiryId);
  if (linkedToId === fu.id) throw new Error('A follow-up cannot link to itself.');
  linkOk(db, fu.enquiryId, linkedToId);
  fu.linkHistory.push({ at: nowIso(), by: actor.id, from: fu.linkedToId, to: linkedToId || null });
  fu.linkedToId = linkedToId || null;
  audit(db, actor, 'FOLLOWUP_LINK_CHANGED', 'followup', fu.fuNo);
}

/** Explicit resolution → Closed + archived (FRD 5.4.2 BL7, BL9, BR2 BL9, BL10, BL21). */
export function resolveEnquiry(db, actor, enquiryId, { closureReasonId, closureNote }) {
  need(actor, 'enquiry.resolve');
  const e = openEnquiry(db, enquiryId);
  const responded = hasResponseSent(db, enquiryId);
  const f = {};
  if (!closureNote?.trim()) f.closureNote = 'Closure note is required';
  if (!responded && !closureReasonId) f.closureReasonId = 'No "Response sent" follow-up exists — select a closure reason';
  if (Object.keys(f).length) throw new ValidationError(f);
  Object.assign(e, {
    status: 'CLOSED', archived: true, closedAt: nowIso(), closedBy: actor.id, closureReasonId: closureReasonId || '',
    closureNote: closureNote.trim(), closedWithoutResponse: !responded,
  });
  audit(db, actor, 'ENQUIRY_CLOSED', 'enquiry', `${e.ref}${responded ? '' : ' — closed without recorded response'}`);
}

/** Reopening: Focal requests with justification; a different Manager approves (FRD BL16, BL24). */
export function requestReopen(db, actor, enquiryId, justification) {
  need(actor, 'reopen.request');
  const e = db.enquiries.find((x) => x.id === enquiryId);
  if (e.status !== 'CLOSED') throw new Error('Only closed enquiries can be reopened.');
  if (!justification?.trim()) throw new ValidationError({ justification: 'Justification is required' });
  if (db.reopenRequests.some((r) => r.enquiryId === enquiryId && r.status === 'PENDING'))
    throw new Error('A reopening request is already pending for this enquiry.');
  db.reopenRequests.push({ id: uid('rq'), enquiryId, requestedBy: actor.id, at: nowIso(), justification: justification.trim(), status: 'PENDING' });
  audit(db, actor, 'REOPEN_REQUESTED', 'enquiry', `${e.ref}: ${justification}`);
  alertManagersTpl(db, 'REOPEN_REQUESTED', { actor: actor.name, ref: e.ref }, actor.id);
}

export function decideReopen(db, actor, requestId, approve, comment = '') {
  need(actor, 'reopen.approve');
  const r = db.reopenRequests.find((x) => x.id === requestId);
  if (r.status !== 'PENDING') throw new Error('This request has already been decided.');
  if (r.requestedBy === actor.id) throw new Error('The approver must be a Manager other than the requester.');
  const e = db.enquiries.find((x) => x.id === r.enquiryId);
  Object.assign(r, { status: approve ? 'APPROVED' : 'REJECTED', decidedBy: actor.id, decidedAt: nowIso(), comment });
  if (approve) {
    e.reopenHistory.push({ closedAt: e.closedAt, closedBy: e.closedBy, closureNote: e.closureNote, closureReasonId: e.closureReasonId, reopenedAt: nowIso(), approvedBy: actor.id, requestId: r.id });
    Object.assign(e, { status: 'OPEN', archived: false, reopenCount: e.reopenCount + 1, reopenedAt: nowIso(), closedAt: null, closedBy: null });
  }
  audit(db, actor, approve ? 'REOPEN_APPROVED' : 'REOPEN_REJECTED', 'enquiry', `${e.ref}${comment ? `: ${comment}` : ''}`);
  const requester = db.users.find((u) => u.id === r.requestedBy);
  if (requester) sendTemplate(db, 'REOPEN_DECIDED', requester.email, { decision: approve ? 'approved' : 'rejected', ref: e.ref, comment: comment || 'No comment.' });
}
