import { audit } from '../lib/audit';
import { nowIso, uid, newReference, validateWtoSymbol } from '../lib/utils';
import { can } from '../lib/permissions';

/** Columns of the legacy-register import file (FRD 6.2, ToR 3.1.6). */
export const MIGRATION_COLUMNS = ['Reference No', 'Origin', 'Category', 'Country Raising', 'Country Receiving', 'Date', 'Notification No', 'Summary', 'Status'];

export const MIGRATION_SAMPLE = [
  MIGRATION_COLUMNS,
  ['LEG-2024-001', 'Bhutan SPS Notification', 'Food Safety', 'India', 'Bhutan', '2024-03-14', 'G/SPS/N/BTN/9', 'India asked about HPAI import restrictions on eggs.', 'Closed'],
  ['LEG-2024-002', 'Foreign SPS Notification', 'Plant Health', 'Bhutan', 'Thailand', '2024-06-02', 'G/SPS/N/THA/688', 'Comments on Thailand citrus pest list.', 'Open'],
  ['', 'Other related SPS Enquiries', 'Animal Health', 'Nepal', 'Bhutan', '2024-08-19', '', 'Nepal asked about veterinary certificate for yak cheese.', 'Closed'],
  ['LEG-2024-004', 'Unknown origin', 'Food Safety', 'India', 'Bhutan', '2024-13-01', 'BAD', '', 'Pending'],
];

const find = (db, type, v) => {
  const s = String(v || '').trim().toLowerCase();
  return db.masters.find((m) => m.type === type && (m.name.toLowerCase() === s || m.code?.toLowerCase() === s));
};

/** Validates parsed rows without changing anything. Returns { valid, errors }. */
export function validateMigrationRows(db, rows) {
  const valid = [];
  const errors = [];
  const seenRefs = new Set(db.enquiries.map((e) => e.legacyRef).filter(Boolean));
  rows.forEach((r) => {
    const msgs = [];
    const origin = find(db, 'origin', r.Origin);
    const category = find(db, 'category', r.Category);
    const raising = find(db, 'country', r['Country Raising']);
    const receiving = find(db, 'country', r['Country Receiving']);
    if (!origin) msgs.push(`Origin "${r.Origin}" is not in the Origin master`);
    if (!category) msgs.push(`Category "${r.Category}" is not in the Category master`);
    if (!raising) msgs.push(`Country raising "${r['Country Raising']}" is not in the Country master`);
    if (!receiving) msgs.push(`Country receiving "${r['Country Receiving']}" is not in the Country master`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.Date || '') || Number.isNaN(Date.parse(r.Date))) msgs.push(`Date "${r.Date}" must be YYYY-MM-DD`);
    if (!r.Summary) msgs.push('Summary is required');
    const status = String(r.Status || '').toUpperCase();
    if (!['OPEN', 'CLOSED'].includes(status)) msgs.push(`Status "${r.Status}" must be Open or Closed`);
    if (origin && ['BTN', 'FOREIGN'].includes(origin.code)) {
      const err = validateWtoSymbol(r['Notification No']);
      if (err) msgs.push(err);
    }
    const ref = r['Reference No'];
    if (ref && seenRefs.has(ref)) msgs.push(`Reference "${ref}" was already imported`);
    if (ref) seenRefs.add(ref);
    if (msgs.length) errors.push({ rowNo: r.rowNo, ref: ref || '—', messages: msgs });
    else valid.push({ rowNo: r.rowNo, r, origin, category, raising, receiving, status });
  });
  return { valid, errors };
}

/** Imports the valid rows as migrated records (flag + source file reference, excluded from timeliness). */
export function importMigrated(db, actor, fileName, rows) {
  if (!can(actor, 'settings')) throw new Error('Only the NEP Manager can import legacy records.');
  const { valid, errors } = validateMigrationRows(db, rows);
  if (!valid.length) throw new Error('No valid rows to import. Fix the file and try again.');
  const internal = db.masters.find((m) => m.type === 'classification' && m.code === 'INTERNAL')?.id || '';
  const at = nowIso();
  const batch = uid('mig');
  valid.forEach(({ rowNo, r, origin, category, raising, receiving, status }) => {
    db.enquiries.push({
      id: uid('e'), ref: newReference(), legacyRef: r['Reference No'] || null, status, archived: status === 'CLOSED',
      originId: origin.id, sourceId: '', categoryId: category.id, subcategoryId: '', relatedId: '', entity: '',
      countryRaisingId: raising.id, countryReceivingId: receiving.id, date: r.Date, channelId: '',
      notificationNo: r['Notification No'] || '', wtoNepId: '', verificationId: '', classificationId: internal, summary: r.Summary,
      actionTypeId: '', actionById: '', competentAuthorityId: '', actionDate: '', actionSummary: '',
      notificationFiles: [], supportingFiles: [], createdBy: actor.id, receivedAt: `${r.Date}T00:00:00.000Z`,
      updatedAt: at, registeredAt: at, registeredBy: actor.id,
      closedAt: status === 'CLOSED' ? `${r.Date}T00:00:00.000Z` : null, closedBy: status === 'CLOSED' ? actor.id : null,
      closureReasonId: '', closureNote: status === 'CLOSED' ? 'Closed in the legacy register (migrated).' : '', closedWithoutResponse: false,
      reopenCount: 0, reopenedAt: null, reopenHistory: [], versions: [], migrated: true,
      sourceFileRef: `${fileName} (row ${rowNo})`, migrationBatch: batch,
    });
  });
  const summary = { file: fileName, rowsInFile: rows.length, imported: valid.length, rejected: errors.length, batch, at };
  db.migrations.unshift(summary);
  audit(db, actor, 'DATA_MIGRATED', 'enquiry', `${fileName}: ${valid.length} imported, ${errors.length} rejected`, null, summary);
  return summary;
}
