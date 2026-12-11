import { byId, codeOf, bhutan } from './masters';
import { validateWtoSymbol, daysSince } from './utils';

export const originCode = (db, e) => codeOf(db, e.originId);

/** true = raised by Bhutan, false = received by Bhutan, null = undetermined. */
export function raisedByBhutan(db, e) {
  const o = originCode(db, e);
  if (o === 'FOREIGN') return true;
  if (o === 'BTN') return false;
  if (o === 'OTHER') {
    const s = codeOf(db, e.sourceId);
    if (!s) return null;
    return s === 'BHUTAN';
  }
  return null;
}

export function dateLabel(db, e) {
  const r = raisedByBhutan(db, e);
  return r === null ? 'Date of Enquiry' : r ? 'Date Raised' : 'Date Received';
}

export function channelLabel(db, e) {
  const r = raisedByBhutan(db, e);
  return r === null ? 'Communication Channel' : r ? 'Channel of Submission' : 'Channel of Receipt';
}

/** Which country field the system fills with Bhutan (FRD 5.3.4 BR-2 BL3–5). */
export function lockedCountry(db, e) {
  const r = raisedByBhutan(db, e);
  if (r === true) return 'countryRaisingId';
  if (r === false) return 'countryReceivingId';
  return null;
}

export function applyAutoCountries(db, e) {
  const btn = bhutan(db);
  const locked = lockedCountry(db, e);
  const next = { ...e };
  if (locked) next[locked] = btn.id;
  if (codeOf(db, e.sourceId) === 'DOMESTIC') next.countryRaisingId = btn.id;
  return next;
}

const needsNotification = (code) => code === 'BTN' || code === 'FOREIGN';

/** Server-side style re-validation of every origin-dependent rule (FRD 5.3.4 BL12, BL18). */
export function validateEnquiry(db, e) {
  const f = {};
  const req = (k, msg) => { if (!e[k] || !String(e[k]).trim()) f[k] = msg; };
  const activeRef = (k, type) => {
    if (!e[k]) return;
    const m = byId(db, e[k]);
    if (!m || m.type !== type) f[k] = 'Invalid selection';
    else if (!m.active) f[k] = `"${m.name}" is no longer active — choose a current value`;
  };
  req('originId', 'Enquiry Origin is required');
  req('categoryId', 'Enquiry Category is required');
  req('relatedId', 'Enquiry Related is required');
  req('countryRaisingId', 'Country raising enquiry is required');
  req('countryReceivingId', 'Country receiving enquiry is required');
  req('date', 'Date is required');
  req('channelId', 'Communication channel is required');
  req('summary', 'Summary of enquiry request is required');
  [['originId', 'origin'], ['sourceId', 'source'], ['categoryId', 'category'], ['subcategoryId', 'subcategory'],
    ['relatedId', 'related'], ['countryRaisingId', 'country'], ['countryReceivingId', 'country'],
    ['channelId', 'channel'], ['classificationId', 'classification'], ['actionById', 'actionBy'],
    ['actionTypeId', 'actionType'], ['competentAuthorityId', 'competentAuthority']].forEach(([k, t]) => activeRef(k, t));

  const o = originCode(db, e);
  if (o === 'OTHER') {
    req('sourceId', 'Enquiry Source is required for Other related SPS enquiries');
    req('entity', 'Entity raising the enquiry is required');
  }
  if (needsNotification(o)) {
    const err = validateWtoSymbol(e.notificationNo);
    if (err) f.notificationNo = err;
  }
  if (e.subcategoryId && byId(db, e.subcategoryId)?.parentId !== e.categoryId)
    f.subcategoryId = 'Sub-category does not belong to the selected category';
  if (e.date && new Date(e.date) > new Date()) f.date = 'Date cannot be in the future';

  const btn = bhutan(db)?.id;
  const locked = lockedCountry(db, e);
  if (locked && e[locked] !== btn) f[locked] = 'Must be Bhutan for this origin';
  if (o === 'BTN' && e.countryRaisingId === btn) f.countryRaisingId = 'Select the WTO Member raising the enquiry';
  if (o === 'FOREIGN' && e.countryReceivingId === btn) f.countryReceivingId = 'Select the notifying Member';

  if (e.actionById || e.actionDate || e.actionSummary || e.actionTypeId) {
    req('actionTypeId', 'Action type is required when an action is recorded');
    req('actionById', 'Action Taken By is required when an action is recorded');
    req('actionDate', 'Action date is required when an action is recorded');
    req('actionSummary', 'Action / response summary is required');
    if (codeOf(db, e.actionById) === 'CA') req('competentAuthorityId', 'Select the competent authority');
  }
  return f;
}

export const liveFollowUps = (db, enquiryId) =>
  db.followUps.filter((x) => x.enquiryId === enquiryId && !x.supersededById);

export function hasResponseSent(db, enquiryId) {
  return liveFollowUps(db, enquiryId).some((x) => codeOf(db, x.actionTypeId) === 'RESPONSE_SENT');
}

export function lastActivity(db, e) {
  const fus = db.followUps.filter((x) => x.enquiryId === e.id).map((x) => x.createdAt);
  return [e.registeredAt, e.reopenedAt, ...fus].filter(Boolean).sort().pop();
}

/** Pending follow-up: Open and no follow-up within N days (FRD 5.5.1.1 BR2 BL4). */
export const isPending = (db, e) =>
  e.status === 'OPEN' && daysSince(lastActivity(db, e)) >= db.settings.pendingFollowUpDays;

/** Domestic / International / Raised by Bhutan classification for the dashboard & report. */
export function scopeOf(db, e) {
  const o = originCode(db, e);
  if (o === 'FOREIGN') return 'Enquiry raised by Bhutan';
  if (o === 'BTN') return 'International';
  const s = codeOf(db, e.sourceId);
  return s === 'DOMESTIC' ? 'Domestic' : s === 'BHUTAN' ? 'Enquiry raised by Bhutan' : 'International';
}
