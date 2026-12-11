import { label, codeOf } from '../../lib/masters';
import { isPending, lastActivity, originCode, scopeOf } from '../../lib/enquiryRules';
import { daysSince, fmtDate } from '../../lib/utils';

const name = (db, id) => db.users.find((u) => u.id === id)?.name || '—';

const enquiryCols = (db) => [
  { key: 'ref', label: 'Reference', get: (e) => e.ref },
  { key: 'notif', label: 'Notification No.', get: (e) => e.notificationNo || '—' },
  { key: 'origin', label: 'Origin', get: (e) => label(db, e.originId) },
  { key: 'cat', label: 'Category', get: (e) => label(db, e.categoryId) },
  { key: 'raise', label: 'Country raising', get: (e) => label(db, e.countryRaisingId) },
  { key: 'recv', label: 'Country receiving', get: (e) => label(db, e.countryReceivingId) },
  { key: 'date', label: 'Date of enquiry', get: (e) => e.date },
  { key: 'status', label: 'Status', get: (e) => e.status + (e.reopenCount ? ` (reopened ×${e.reopenCount})` : '') },
  { key: 'fu', label: 'Follow-ups', get: (e) => db.followUps.filter((f) => f.enquiryId === e.id && !f.supersededById).length },
  { key: 'summary', label: 'Summary', get: (e) => e.summary },
];

const byOrigin = (code) => (db, rows) => rows.filter((e) => originCode(db, e) === code);

/** Response time from system timestamps; migrated records excluded (FRD 5.5.1.1 BL5, 6.2). */
const responseDays = (db, e) => {
  if (e.migrated) return 'excluded (migrated)';
  const sent = db.followUps.filter((f) => f.enquiryId === e.id && codeOf(db, f.actionTypeId) === 'RESPONSE_SENT').map((f) => f.createdAt).sort()[0];
  return sent ? Math.max(0, Math.round((new Date(sent) - new Date(e.receivedAt)) / 86400000)) : '—';
};

export const REPORTS = [
  { key: 'btn', name: 'Bhutan SPS Notification Enquiry Report', desc: 'Enquiries and comments received from other entities on Bhutan SPS notifications.', rows: byOrigin('BTN'), cols: enquiryCols },
  { key: 'foreign', name: 'Foreign SPS Notification Enquiry Report', desc: 'Enquiries raised by Bhutan concerning foreign SPS notifications.', rows: byOrigin('FOREIGN'), cols: enquiryCols },
  { key: 'other', name: 'Other Related SPS Enquiry Report', desc: 'SPS enquiries not associated with a notification.', rows: byOrigin('OTHER'),
    cols: (db) => [...enquiryCols(db).filter((c) => c.key !== 'notif'), { key: 'src', label: 'Source', get: (e) => label(db, e.sourceId) }, { key: 'ent', label: 'Entity', get: (e) => e.entity }] },
  { key: 'responses', name: 'Response and Clarification Report', desc: 'Responses, clarifications and subsequent exchanges recorded against enquiries.', followUps: true,
    rows: (db, rows) => { const ids = new Set(rows.map((e) => e.id)); return db.followUps.filter((f) => ids.has(f.enquiryId)); },
    cols: (db) => [
      { key: 'ref', label: 'Enquiry', get: (f) => db.enquiries.find((e) => e.id === f.enquiryId)?.ref },
      { key: 'fu', label: 'Follow-up', get: (f) => f.fuNo },
      { key: 'type', label: 'Action type', get: (f) => label(db, f.actionTypeId) },
      { key: 'by', label: 'Action taken by', get: (f) => `${label(db, f.actionById)}${f.competentAuthorityId ? ` (${label(db, f.competentAuthorityId)})` : ''}` },
      { key: 'date', label: 'Action date', get: (f) => f.date },
      { key: 'rec', label: 'Recorded', get: (f) => `${fmtDate(f.createdAt)} · ${name(db, f.createdBy)}` },
      { key: 'state', label: 'Version', get: (f) => (f.supersededById ? 'Superseded' : f.correctsId ? 'Correction' : 'Original') },
      { key: 'sum', label: 'Summary', get: (f) => f.summary },
    ] },
  { key: 'open', name: 'Open and Pending Follow-up Report', desc: 'Open enquiries and those requiring further follow-up.', rows: (db, rows) => rows.filter((e) => e.status === 'OPEN'),
    cols: (db) => [...enquiryCols(db).slice(0, 7), { key: 'last', label: 'Last activity', get: (e) => fmtDate(lastActivity(db, e)) },
      { key: 'idle', label: 'Days idle', get: (e) => daysSince(lastActivity(db, e)) }, { key: 'pend', label: 'Pending', get: (e) => (isPending(db, e) ? 'Yes' : 'No') }] },
  { key: 'closed', name: 'Closed Enquiry Report', desc: 'Enquiries resolved and closed.', rows: (db, rows) => rows.filter((e) => e.status === 'CLOSED'),
    cols: (db) => [...enquiryCols(db).slice(0, 7), { key: 'closed', label: 'Closed', get: (e) => fmtDate(e.closedAt) }, { key: 'cby', label: 'Closed by', get: (e) => name(db, e.closedBy) },
      { key: 'rt', label: 'Days to first response', get: (e) => responseDays(db, e) }, { key: 'note', label: 'Closure note', get: (e) => e.closureNote }] },
  { key: 'summary', name: 'SPS Enquiry Summary Report', desc: 'Consolidated counts by origin, country, category, month and status.', summaryLevel: true,
    rows: (db, rows) => {
      const out = [];
      const dims = [['Origin', (e) => label(db, e.originId)], ['SPS category', (e) => label(db, e.categoryId)],
        ['Country raising', (e) => label(db, e.countryRaisingId)], ['Month', (e) => e.date.slice(0, 7)], ['Scope', (e) => scopeOf(db, e)]];
      dims.forEach(([dim, fn]) => {
        const m = new Map();
        rows.forEach((e) => { const k = fn(e); const c = m.get(k) || { total: 0, open: 0, closed: 0 }; c.total += 1; c[e.status === 'OPEN' ? 'open' : 'closed'] += 1; m.set(k, c); });
        m.forEach((c, k) => out.push({ id: `${dim}-${k}`, dim, value: k, ...c }));
      });
      return out;
    },
    cols: () => [{ key: 'dim', label: 'Dimension', get: (r) => r.dim }, { key: 'v', label: 'Value', get: (r) => r.value },
      { key: 't', label: 'Total', get: (r) => r.total }, { key: 'o', label: 'Open', get: (r) => r.open }, { key: 'c', label: 'Closed', get: (r) => r.closed }] },
  { key: 'scope', name: 'Domestic, International and Enquiry Raised by Bhutan Report', desc: 'Enquiries classified by scope with origin, category, country, entity, date and status.', rows: (db, rows) => rows,
    cols: (db) => [{ key: 'scope', label: 'Scope', get: (e) => scopeOf(db, e) }, ...enquiryCols(db).slice(0, 8), { key: 'ent', label: 'Entity', get: (e) => e.entity || '—' }] },
  { key: 'noresp', name: 'Closures Without Response Report', desc: 'Closed without a “Response sent” follow-up — for monthly sample review by the Manager.',
    rows: (db, rows) => rows.filter((e) => e.status === 'CLOSED' && e.closedWithoutResponse),
    cols: (db) => [{ key: 'ref', label: 'Reference', get: (e) => e.ref }, { key: 'origin', label: 'Origin', get: (e) => label(db, e.originId) },
      { key: 'reason', label: 'Closure reason', get: (e) => label(db, e.closureReasonId) }, { key: 'by', label: 'Closing user', get: (e) => name(db, e.closedBy) },
      { key: 'date', label: 'Closed on', get: (e) => fmtDate(e.closedAt) }, { key: 'month', label: 'Review month', get: (e) => e.closedAt?.slice(0, 7) },
      { key: 'note', label: 'Closure note', get: (e) => e.closureNote }] },
];
