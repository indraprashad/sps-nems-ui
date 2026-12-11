import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, ShieldCheck } from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { useToast } from '../../components/Toast';
import { fmtDateTime } from '../../lib/utils';
import { audit, verifyAuditChain } from '../../lib/audit';
import { Alert, Badge, Button, Card, Field, Input, PageHeader, Select, Table } from '../../components/ui';
import AuditDiff from './audit/AuditDiff';
import { exportAudit } from './audit/auditExport';

const GROUPS = { session: 'Sign-in & sessions', user: 'Users', enquiry: 'Enquiries', followup: 'Follow-ups', master: 'Master data', settings: 'Settings', report: 'Reports & exports', password: 'Password resets', zest: 'ZESt', outbox: 'Email / SMS' };
const EMPTY = { q: '', entity: '', userId: '', action: '', outcome: '', from: '', to: '' };
const PAGE = 100;
const plain = (a) => a.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());

/** Audit trail viewer: filters, before/after, hash-chain verification and export (NFR 1.2.4). */
export default function Audit() {
  const { db, me, run } = useStore();
  const toast = useToast();
  const [f, setF] = useState(EMPTY);
  const [limit, setLimit] = useState(PAGE);
  const [check, setCheck] = useState(null);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setLimit(PAGE); };

  const rows = useMemo(() => db.audit.filter((a) => (!f.entity || a.entity === f.entity)
    && (!f.userId || (f.userId === 'system' ? !a.userId : a.userId === f.userId))
    && (!f.action || a.action === f.action) && (!f.outcome || a.outcome === f.outcome)
    && (!f.from || a.at.slice(0, 10) >= f.from) && (!f.to || a.at.slice(0, 10) <= f.to)
    && (!f.q || `${a.action} ${a.detail} ${a.userName}`.toLowerCase().includes(f.q.toLowerCase()))), [db.audit, f]);

  const actions = useMemo(() => [...new Set(db.audit.map((a) => a.action))].sort().map((a) => ({ value: a, label: plain(a) })), [db.audit]);
  const users = [{ value: 'system', label: 'System' }, ...db.users.map((u) => ({ value: u.id, label: u.name }))];
  const filterText = Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('; ') || 'None';

  const verify = () => {
    const r = verifyAuditChain(db);
    setCheck({ ...r, at: new Date().toISOString() });
    toast(r.ok ? `Integrity verified: ${r.checked} entries, chain intact` : 'Integrity check FAILED — see details', r.ok ? 'green' : 'red');
  };
  const doExport = async (format) => {
    const r = verifyAuditChain(db);
    const hash = await exportAudit(rows, format, { user: `${me.name} (${me.empId})`, filters: filterText, chain: r.ok ? 'Intact' : `Broken at ${r.brokenAt}` });
    run((d, actor) => audit(d, actor, 'AUDIT_LOG_EXPORTED', 'report', `${rows.length} entries as ${format.toUpperCase()} · sha256 ${hash.slice(0, 12)}…`));
    toast(`Audit log exported (${rows.length} entries)`, 'green');
  };

  return (
    <div>
      <PageHeader title="Audit Trail" subtitle="Append-only, hash-chained record of user activity and system changes (retained after account deactivation)."
        actions={<>
          <Button variant="secondary" icon={ShieldCheck} onClick={verify}>Verify integrity</Button>
          <Button variant="secondary" icon={FileSpreadsheet} onClick={() => doExport('xlsx')}>Excel</Button>
          <Button variant="ghost" icon={Download} onClick={() => doExport('csv')}>CSV</Button>
        </>} />
      {check && (check.ok
        ? <Alert tone="green" className="mb-4">Chain intact: all {check.checked} entries match their SHA-256 hashes and link to the entry before them (checked {fmtDateTime(check.at)}).</Alert>
        : <Alert tone="red" className="mb-4">Tampering detected at entry {check.checked + 1} ({check.entry.action}, {fmtDateTime(check.entry.at)}). Entries from here on cannot be trusted; report this to the NEP Manager and BtCIRT.</Alert>)}
      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Search"><Input placeholder="Action, detail, user" value={f.q} onChange={set('q')} /></Field>
          <Field label="User"><Select options={users} value={f.userId} onChange={set('userId')} placeholder="All users" /></Field>
          <Field label="Action"><Select options={actions} value={f.action} onChange={set('action')} placeholder="All actions" /></Field>
          <Field label="Area"><Select options={Object.entries(GROUPS).map(([value, label]) => ({ value, label }))} value={f.entity} onChange={set('entity')} placeholder="All areas" /></Field>
          <Field label="From"><Input type="date" value={f.from} onChange={set('from')} /></Field>
          <Field label="To"><Input type="date" value={f.to} onChange={set('to')} /></Field>
          <Field label="Outcome"><Select options={[{ value: 'success', label: 'Success' }, { value: 'failure', label: 'Failure / denied' }]} value={f.outcome} onChange={set('outcome')} placeholder="All" /></Field>
          <div className="flex items-end"><Button variant="ghost" onClick={() => setF(EMPTY)}>Clear filters</Button></div>
        </div>
      </Card>
      <Card bodyClass="">
        <Table rows={rows.slice(0, limit)} empty="No activity matches the filters" columns={[
          { key: 'at', label: 'When', render: (a) => <span className="text-xs whitespace-nowrap">{fmtDateTime(a.at)}</span> },
          { key: 'u', label: 'User', render: (a) => a.userName },
          { key: 'a', label: 'Action', render: (a) => <div><div className="text-sm">{plain(a.action)}</div><div className="text-xs text-slate-500">{GROUPS[a.entity] || a.entity}</div></div> },
          { key: 'o', label: 'Outcome', render: (a) => <Badge tone={a.outcome === 'failure' ? 'red' : 'green'}>{a.outcome === 'failure' ? 'Failure' : 'Success'}</Badge> },
          { key: 'd', label: 'Detail', render: (a) => <span className="text-xs">{a.detail}</span> },
          { key: 'c', label: 'Before → after', render: (a) => <AuditDiff before={a.before} after={a.after} /> },
          { key: 's', label: 'Source', render: (a) => <span className="text-xs text-slate-600">{a.source}</span> },
          { key: 'h', label: 'Hash', render: (a) => <span className="font-mono text-[10px] text-slate-600" title={a.hash}>{a.hash?.slice(0, 10)}…</span> },
        ]} />
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-xs text-slate-600">
          <span>Showing {Math.min(limit, rows.length)} of {rows.length}</span>
          {rows.length > limit && <Button size="sm" variant="ghost" onClick={() => setLimit(limit + PAGE)}>Show more</Button>}
        </div>
      </Card>
    </div>
  );
}
