import { audit, sendTemplate } from '../lib/audit';
import { nowIso, today, uid, ValidationError } from '../lib/utils';
import { can, ROLE_LABEL } from '../lib/permissions';

const needUsers = (actor) => { if (!can(actor, 'users')) throw new Error('Only the NEP Manager can do this.'); };
const userName = (db, id) => db.users.find((u) => u.id === id)?.name || '—';

// ---- Delegation records (FRD 5.2.3.2 BL15) ----

export const delegationStatus = (d) => {
  if (d.revokedAt) return 'REVOKED';
  const t = today();
  if (t < d.start) return 'SCHEDULED';
  if (t > d.end) return 'EXPIRED';
  return 'ACTIVE';
};

export function addDelegation(db, actor, form) {
  needUsers(actor);
  const f = {};
  const from = db.users.find((u) => u.id === form.fromUserId);
  const to = db.users.find((u) => u.id === form.toUserId);
  if (!from) f.fromUserId = 'Select who is delegating';
  if (!to) f.toUserId = 'Select the stand-in';
  if (from && to && from.id === to.id) f.toUserId = 'The stand-in must be a different person';
  if (to && to.status !== 'ACTIVE') f.toUserId = 'The stand-in must have an active account';
  if (to && to.roles.includes('READONLY')) f.toUserId = 'A Read-only user cannot act as a stand-in';
  if (!form.start) f.start = 'Start date is required';
  if (!form.end) f.end = 'End date is required';
  if (form.start && form.end && form.end < form.start) f.end = 'End date must be after the start date';
  if (!form.reason?.trim()) f.reason = 'Give a reason (e.g. leave, training)';
  if (from && from.id === actor.id && !form.approverId) f.approverId = 'Another Manager must approve your own delegation';
  if (form.approverId && form.approverId === form.fromUserId) f.approverId = 'The approver cannot be the person delegating';
  if (Object.keys(f).length) throw new ValidationError(f);
  const d = {
    id: uid('dl'), fromUserId: from.id, toUserId: to.id, start: form.start, end: form.end, reason: form.reason.trim(),
    scope: form.scope || 'All duties', approverId: form.approverId || actor.id, createdAt: nowIso(), createdBy: actor.id, revokedAt: null,
  };
  db.delegations.unshift(d);
  audit(db, actor, 'DELEGATION_CREATED', 'user', `${from.name} → ${to.name}, ${d.start} to ${d.end} (${d.scope})`, null,
    { from: from.name, to: to.name, start: d.start, end: d.end, reason: d.reason, approver: userName(db, d.approverId) });
  sendTemplate(db, 'DELEGATION_CREATED', to.email, { from: from.name, start: d.start, end: d.end, reason: d.reason });
  return d;
}

export function revokeDelegation(db, actor, id) {
  needUsers(actor);
  const d = db.delegations.find((x) => x.id === id);
  if (!d || d.revokedAt) return;
  d.revokedAt = nowIso();
  d.revokedBy = actor.id;
  audit(db, actor, 'DELEGATION_REVOKED', 'user', `${userName(db, d.fromUserId)} → ${userName(db, d.toUserId)}`);
}

// ---- Periodic access review (NFR 1.2.3f) ----

export function startAccessReview(db, actor, dueDate) {
  needUsers(actor);
  if (!dueDate) throw new ValidationError({ dueDate: 'Set a due date' });
  if (db.accessReviews.some((r) => !r.closedAt)) throw new Error('Finish the open access review first.');
  const r = { id: uid('ar'), startedAt: nowIso(), startedBy: actor.id, dueDate, decisions: {}, closedAt: null };
  db.accessReviews.unshift(r);
  audit(db, actor, 'ACCESS_REVIEW_STARTED', 'user', `Due ${dueDate}`);
  return r;
}

export function decideAccess(db, actor, reviewId, userId, decision, note = '') {
  needUsers(actor);
  const r = db.accessReviews.find((x) => x.id === reviewId);
  const u = db.users.find((x) => x.id === userId);
  if (!r || r.closedAt) throw new Error('This review is closed.');
  if (u.id === actor.id) throw new Error('You cannot review your own access. Another Manager must do it.');
  if (decision === 'REVOKE' && !note.trim()) throw new Error('Give a reason for revoking access.');
  r.decisions[userId] = { decision, note: note.trim(), by: actor.id, at: nowIso() };
  const roles = u.roles.map((x) => ROLE_LABEL[x]).join(', ');
  if (decision === 'REVOKE' && u.status === 'ACTIVE') {
    u.status = 'INACTIVE';
    audit(db, actor, 'ACCESS_REVOKED', 'user', `${u.name} (${roles}): ${note}`, { status: 'ACTIVE' }, { status: 'INACTIVE' });
  } else {
    audit(db, actor, 'ACCESS_CONFIRMED', 'user', `${u.name} (${roles})`);
  }
}

export function closeAccessReview(db, actor, reviewId) {
  needUsers(actor);
  const r = db.accessReviews.find((x) => x.id === reviewId);
  const pending = db.users.filter((u) => u.status !== 'PENDING' && u.id !== r.startedBy && !r.decisions[u.id]);
  if (pending.length) throw new Error(`${pending.length} account(s) still need a decision.`);
  r.closedAt = nowIso();
  audit(db, actor, 'ACCESS_REVIEW_CLOSED', 'user', `${Object.keys(r.decisions).length} decisions recorded`);
}
