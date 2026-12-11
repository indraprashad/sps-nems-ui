import { audit, alertManagersTpl } from '../lib/audit';
import { nowIso } from '../lib/utils';
import { can } from '../lib/permissions';

/** 'YYYY-MM' of the calendar month before `date`. */
export const previousMonth = (date = new Date()) => {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 1, 1));
  return d.toISOString().slice(0, 7);
};

export const monthLabel = (ym) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const noResponseClosures = (db, ym) =>
  db.enquiries.filter((e) => e.status === 'CLOSED' && e.closedWithoutResponse && e.closedAt?.slice(0, 7) === ym);

// Deterministic sample (same month → same sample), so the review is reproducible.
function sampleIds(ids, n, seedText) {
  let seed = [...seedText].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  return [...ids].sort(() => rnd() - 0.5).slice(0, n);
}

/**
 * Creates the monthly "closures without response" review (FRD 5.4.2 BL21) and notifies Managers.
 * Called by the scheduler for the previous month, or by a Manager for any month.
 */
export function createNoResponseReview(db, actor, ym = previousMonth()) {
  if (actor && !can(actor, 'reopen.approve')) throw new Error('Only the NEP Manager can start this review.');
  const existing = db.noResponseReviews.find((r) => r.month === ym);
  if (existing) return existing;
  const list = noResponseClosures(db, ym);
  const n = Math.min(list.length, db.settings.noResponseSampleSize ?? 3);
  const review = {
    month: ym, createdAt: nowIso(), createdBy: actor?.id || null, totalIds: list.map((e) => e.id),
    sampleIds: sampleIds(list.map((e) => e.id), n, ym), items: {}, notifiedAt: null, completedAt: null,
  };
  db.noResponseReviews.unshift(review);
  if (list.length) {
    alertManagersTpl(db, 'NO_RESPONSE_REVIEW', { month: monthLabel(ym), count: list.length, sample: n });
    review.notifiedAt = nowIso();
  }
  audit(db, actor, 'NO_RESPONSE_REVIEW_CREATED', 'enquiry', `${monthLabel(ym)}: ${list.length} closure(s), ${n} sampled`);
  return review;
}

export function markReviewed(db, actor, ym, enquiryId, outcome, comment) {
  if (!can(actor, 'reopen.approve')) throw new Error('Only the NEP Manager can review closures.');
  const r = db.noResponseReviews.find((x) => x.month === ym);
  const e = db.enquiries.find((x) => x.id === enquiryId);
  if (!r || !e) throw new Error('Review not found.');
  if (e.closedBy === actor.id) throw new Error('You closed this enquiry; another Manager must review it.');
  if (outcome === 'CONCERN' && !comment?.trim()) throw new Error('Describe the concern.');
  r.items[enquiryId] = { outcome, comment: comment?.trim() || '', by: actor.id, byName: actor.name, at: nowIso() };
  if (r.sampleIds.every((id) => r.items[id])) r.completedAt ||= nowIso();
  audit(db, actor, outcome === 'CONCERN' ? 'NO_RESPONSE_CONCERN' : 'NO_RESPONSE_REVIEWED', 'enquiry', `${e.ref}: ${comment || 'closure reason accepted'}`);
}
