import { downloadBytes, escapeCell, fmtDateTime } from '../../../lib/utils';
import { buildXlsx, XLSX_MIME } from '../../../lib/xlsx';
import { diffRows } from './diffRows';

const HEADER = ['When', 'User', 'Area', 'Action', 'Outcome', 'Detail', 'Changes', 'Source', 'Entry hash', 'Previous hash'];

const row = (a) => [
  fmtDateTime(a.at), a.userName, a.entity, a.action, a.outcome || '', a.detail || '',
  diffRows(a.before, a.after).map((d) => `${d.field}: ${d.from} → ${d.to}`).join('; '),
  a.source || '', a.hash || '', a.prevHash || '',
];

/** Exports the (filtered) audit log; returns the SHA-256 of the downloaded file. */
export function exportAudit(rows, format, meta) {
  const stamp = `audit-log-${new Date().toISOString().slice(0, 10)}`;
  if (format === 'xlsx') {
    return downloadBytes(`${stamp}.xlsx`, buildXlsx({
      sheetName: 'Audit log',
      stamp: [['SPS-NEMS', 'Audit trail export'], ['Exported by', meta.user], ['Exported at', fmtDateTime(new Date())], ['Filters', meta.filters], ['Chain check', meta.chain]],
      header: HEADER,
      rows: rows.map(row),
    }), XLSX_MIME);
  }
  const csv = [HEADER, ...rows.map(row)].map((r) => r.map(escapeCell).join(',')).join('\r\n');
  return downloadBytes(`${stamp}.csv`, `\uFEFF${csv}`, 'text/csv;charset=utf-8');
}
