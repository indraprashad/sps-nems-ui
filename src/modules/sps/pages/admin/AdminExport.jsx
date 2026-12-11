import { Braces, FileSpreadsheet, FileDown } from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { useToast } from '../../components/Toast';
import { audit } from '../../lib/audit';
import { downloadBytes, escapeCell } from '../../lib/utils';
import { buildXlsx, XLSX_MIME } from '../../lib/xlsx';
import { typeLabel } from '../../lib/masters';
import { Alert, Button, Card, PageHeader } from '../../components/ui';

// Never export secrets: passwords, tokens, reset codes and OTPs are left out.
const DATASETS = [
  ['users', 'User accounts', (db) => db.users.map((u) => ({
    empId: u.empId, name: u.name, designation: u.designation, division: u.division, agency: u.agency, email: u.email,
    contact: u.contact, roles: u.roles.join('+'), tradeCleared: u.tradeCleared, status: u.status, createdAt: u.createdAt,
    activatedAt: u.activatedAt, lastLoginAt: u.lastLoginAt,
  }))],
  ['masters', 'Master data', (db) => db.masters.map((m) => ({
    type: typeLabel(m.type), name: m.name, code: m.code || '', parent: db.masters.find((p) => p.id === m.parentId)?.name || '',
    active: m.active, effectiveFrom: m.effectiveFrom, effectiveTo: m.effectiveTo || '', sortOrder: m.sortOrder,
  }))],
  ['settings', 'System settings', (db) => Object.entries(db.settings).map(([setting, value]) => ({ setting, value }))],
  ['templates', 'Notification templates', (db) => db.templates.map(({ key, channel, subject, body, active, updatedAt }) => ({ key, channel, subject, body, active, updatedAt: updatedAt || '' }))],
  ['retention', 'Retention schedule', (db) => db.retention],
  ['audit', 'Audit trail', (db) => db.audit.map(({ at, userName, entity, action, outcome, detail, source, hash, prevHash }) => ({ at, userName, entity, action, outcome, detail, source, hash, prevHash }))],
];

/** Admin data export (NFR 1.5.4b): audit log, masters, settings and users as CSV, Excel or JSON. */
export default function AdminExport() {
  const { db, me, run } = useStore();
  const toast = useToast();
  const exportSet = async (key, label, rows, format) => {
    const stamp = `sps-nems-${key}-${new Date().toISOString().slice(0, 10)}`;
    const header = Object.keys(rows[0] || { empty: '' });
    let hash;
    if (format === 'json') {
      hash = await downloadBytes(`${stamp}.json`, JSON.stringify({ exportedBy: me.name, exportedAt: new Date().toISOString(), dataset: label, rows }, null, 2), 'application/json');
    } else if (format === 'xlsx') {
      hash = await downloadBytes(`${stamp}.xlsx`, buildXlsx({
        sheetName: label, stamp: [['SPS-NEMS', label], ['Exported by', `${me.name} (${me.empId})`], ['Exported at', new Date().toISOString()], ['Classification', 'Internal']],
        header, rows: rows.map((r) => header.map((h) => r[h] ?? '')),
      }), XLSX_MIME);
    } else {
      const csv = [header, ...rows.map((r) => header.map((h) => r[h] ?? ''))].map((r) => r.map(escapeCell).join(',')).join('\r\n');
      hash = await downloadBytes(`${stamp}.csv`, `\uFEFF${csv}`, 'text/csv;charset=utf-8');
    }
    run((d, actor) => audit(d, actor, 'ADMIN_EXPORT', 'report', `${label}: ${rows.length} rows as ${format.toUpperCase()} · sha256 ${hash.slice(0, 12)}…`));
    toast(`${label} exported (${rows.length} rows)`, 'green');
  };

  return (
    <div className="max-w-4xl">
      <PageHeader title="Admin Data Export" subtitle="Download system data for backup, audit or hand-over. Every export is logged with the file’s SHA-256 hash." />
      <Alert className="mb-4">Passwords, activation tokens, reset codes and OTPs are never included.</Alert>
      <Card bodyClass="divide-y divide-slate-100">
        {DATASETS.map(([key, label, get]) => {
          const rows = get(db);
          return (
            <div key={key} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1"><div className="font-medium text-slate-900">{label}</div><div className="text-xs text-slate-600">{rows.length} row(s)</div></div>
              <Button size="sm" variant="secondary" icon={FileSpreadsheet} onClick={() => exportSet(key, label, rows, 'xlsx')} aria-label={`${label} as Excel`}>Excel</Button>
              <Button size="sm" variant="secondary" icon={FileDown} onClick={() => exportSet(key, label, rows, 'csv')} aria-label={`${label} as CSV`}>CSV</Button>
              <Button size="sm" variant="ghost" icon={Braces} onClick={() => exportSet(key, label, rows, 'json')} aria-label={`${label} as JSON`}>JSON</Button>
            </div>
          );
        })}
      </Card>
    </div>
  );
}
