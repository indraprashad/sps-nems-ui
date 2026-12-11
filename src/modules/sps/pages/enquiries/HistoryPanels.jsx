import { Badge, Card, Table } from '../../components/ui';
import { label } from '../../lib/masters';
import { fmtDateTime } from '../../lib/utils';
import { actionLabel, requestStatusLabel, requestStatusTone } from '../../lib/labels';

const FIELD = {
  originId: 'Origin', sourceId: 'Source', categoryId: 'Category', subcategoryId: 'Sub-category', relatedId: 'Related',
  entity: 'Entity', countryRaisingId: 'Country raising', countryReceivingId: 'Country receiving', date: 'Date',
  channelId: 'Channel', notificationNo: 'Notification No.', wtoNepId: 'WTO enquiry point', verificationId: 'Verification',
  classificationId: 'Classification', summary: 'Summary', notificationFiles: 'Notification files', supportingFiles: 'Supporting docs',
};

export function VersionHistory({ db, e }) {
  const name = (id) => db.users.find((u) => u.id === id)?.name || '—';
  const show = (k, v) => (k.endsWith('Id') && v && v !== '—' ? label(db, v) : v);
  if (!e.versions.length) return null;
  return (
    <Card title={`Version history (current v${e.versions.length + 1})`} className="mb-4">
      <div className="space-y-4">
        {[...e.versions].reverse().map((v) => (
          <div key={v.no} className="rounded-md border border-slate-200 p-3">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
              <Badge tone="violet">v{v.no}</Badge><span className="font-medium">{name(v.by)}</span>
              <span className="text-xs text-slate-500">{fmtDateTime(v.at)}</span>
              <span className="text-xs text-slate-600">Reason: {v.reason}</span>
            </div>
            <Table rowKey="field" rows={v.changes} columns={[
              { key: 'field', label: 'Field', render: (c) => FIELD[c.field] || c.field },
              { key: 'before', label: 'Before', render: (c) => <span className="text-red-700 line-through">{show(c.field, c.beforeRaw && !Array.isArray(c.beforeRaw) ? c.beforeRaw : c.before)}</span> },
              { key: 'after', label: 'After', render: (c) => <span className="text-emerald-800">{show(c.field, c.afterRaw && !Array.isArray(c.afterRaw) ? c.afterRaw : c.after)}</span> },
            ]} />
          </div>
        ))}
      </div>
    </Card>
  );
}

export function ReopenHistory({ db, e }) {
  const name = (id) => db.users.find((u) => u.id === id)?.name || '—';
  const reqs = db.reopenRequests.filter((r) => r.enquiryId === e.id);
  if (!reqs.length && !e.reopenHistory.length) return null;
  return (
    <Card title="Closure & reopening history" className="mb-4" bodyClass="">
      <Table rows={reqs} columns={[
        { key: 'at', label: 'Requested', render: (r) => `${fmtDateTime(r.at)} · ${name(r.requestedBy)}` },
        { key: 'j', label: 'Justification', render: (r) => r.justification },
        { key: 's', label: 'Decision', render: (r) => <Badge tone={requestStatusTone(r.status)}>{requestStatusLabel(r.status)}</Badge> },
        { key: 'd', label: 'Decided by', render: (r) => (r.decidedBy ? `${name(r.decidedBy)} · ${fmtDateTime(r.decidedAt)}${r.comment ? ` — ${r.comment}` : ''}` : '—') },
      ]} />
      {e.reopenHistory.length > 0 && (
        <div className="border-t border-slate-100 p-4 text-xs text-slate-600">
          Previous closures: {e.reopenHistory.map((h) => `${fmtDateTime(h.closedAt)} by ${name(h.closedBy)} (“${h.closureNote}”)`).join('; ')}
        </div>
      )}
    </Card>
  );
}

export function RecordAudit({ db, e }) {
  const fuNos = db.followUps.filter((f) => f.enquiryId === e.id).map((f) => f.fuNo);
  const rows = db.audit.filter((a) => (e.ref && a.detail?.includes(e.ref)) || a.detail === e.id || fuNos.some((n) => a.detail?.includes(n))).slice(0, 30);
  return (
    <Card title="Activity log for this record" className="mb-4" bodyClass="">
      <Table rows={rows} empty="No activity recorded in this session yet" columns={[
        { key: 'at', label: 'When', render: (a) => fmtDateTime(a.at) },
        { key: 'u', label: 'User', render: (a) => a.userName },
        { key: 'a', label: 'Action', render: (a) => <span className="text-xs">{actionLabel(a.action)}</span> },
        { key: 'd', label: 'Detail', render: (a) => a.detail },
      ]} />
    </Card>
  );
}
