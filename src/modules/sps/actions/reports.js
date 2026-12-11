import { audit, alertManagersTpl } from '../lib/audit';
import { nowIso } from '../lib/utils';

/** Every generated/exported report is logged with filters, row count and file hash (FRD 5.5.2.1 BL8, BL9). */
export function logReport(db, actor, entry) {
  db.reportLog.unshift({ ...entry, at: nowIso(), userId: actor.id, userName: actor.name });
  audit(db, actor, entry.format === 'view' ? 'REPORT_GENERATED' : 'REPORT_EXPORTED', 'report',
    `${entry.reportName} [${entry.format}] ${entry.rows} rows · ${entry.reportId}${entry.hash ? ` · sha256 ${entry.hash.slice(0, 12)}…` : ''}`);
  if (entry.format !== 'view' && entry.rows >= db.settings.largeExportRows) {
    alertManagersTpl(db, 'LARGE_EXPORT_ALERT', { actor: actor.name, rows: entry.rows, report: entry.reportName, reportId: entry.reportId });
  }
}
