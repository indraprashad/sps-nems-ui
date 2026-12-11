import { DEFAULT_SETTINGS } from '../lib/settingsDefs';
import { DEFAULT_TEMPLATES } from '../lib/templates';
import { rechainAudit } from '../lib/audit';

export const DB_VERSION = 2;

const DAY = 86400000;

export const DEFAULT_RETENTION = [
  { recordClass: 'Enquiries & follow-ups', activeYears: 5, archiveYears: 10, legalHold: false, disposal: 'Manager approval, then secure deletion' },
  { recordClass: 'Notification files & supporting documents', activeYears: 5, archiveYears: 10, legalHold: false, disposal: 'Manager approval, then secure deletion' },
  { recordClass: 'Audit trail', activeYears: 1, archiveYears: 6, legalHold: false, disposal: 'Kept in write-once storage; never edited' },
  { recordClass: 'Report & export log', activeYears: 1, archiveYears: 5, legalHold: false, disposal: 'Manager approval' },
  { recordClass: 'User accounts (deactivated)', activeYears: 1, archiveYears: 5, legalHold: false, disposal: 'Anonymise after archive period' },
  { recordClass: 'Email / SMS outbox', activeYears: 1, archiveYears: 0, legalHold: false, disposal: 'Purge message text; keep delivery metadata' },
];

/**
 * Brings saved demo data up to the current shape without losing what the user did.
 * Safe to run repeatedly. Called on load (StoreContext) and at the end of buildSeed().
 */
export function migrateDb(db, { fresh = false } = {}) {
  db.settings = { ...DEFAULT_SETTINGS, ...db.settings };
  db.templates ||= DEFAULT_TEMPLATES.map((t) => ({ ...t }));
  DEFAULT_TEMPLATES.forEach((t) => { if (!db.templates.some((x) => x.key === t.key)) db.templates.push({ ...t }); });
  db.delegations ||= [];
  db.accessReviews ||= [];
  db.noResponseReviews ||= [];
  db.migrations ||= [];
  db.retention ||= DEFAULT_RETENTION.map((r) => ({ ...r }));
  db.zestStatusLog ||= [];
  if (!db.zestStatusLog.length) db.zestStatusLog.push({ at: new Date().toISOString(), available: db.settings.zestAvailable });
  db.zestQueue ||= [];
  // Weekly schedule: on a fresh seed the last run was 2 days ago; on upgraded data, "now",
  // so opening the demo doesn't immediately re-verify (and suspend) the demo accounts.
  db.jobs ||= { zestLastRun: new Date(Date.now() - (fresh ? 2 * DAY : 0)).toISOString() };

  if (!db.masters.some((m) => m.type === 'classification' && m.code === 'STRICT')) {
    const order = Math.max(0, ...db.masters.map((m) => m.sortOrder || 0)) + 1;
    db.masters.push({
      id: `m_strict_${order}`, type: 'classification', name: 'Strictly Confidential', code: 'STRICT', parentId: null,
      active: true, effectiveFrom: '2026-01-01', effectiveTo: null, sortOrder: order, createdAt: new Date().toISOString(),
    });
  }
  const trade = db.masters.find((m) => m.type === 'classification' && m.code === 'TRADE');
  if (trade && trade.name === 'Trade-sensitive') trade.name = 'Confidential – Trade-sensitive';

  db.outbox.forEach((m) => {
    if (!m.status) Object.assign(m, { status: 'sent', attempts: 1, sentAt: m.at });
  });
  db.zestQueue.forEach((q) => { q.nextRetryAt ||= new Date().toISOString(); });

  if (db.audit.some((a) => !a.hash) || (db.version || 1) < DB_VERSION) rechainAudit(db);
  db.version = DB_VERSION;
  return db;
}
