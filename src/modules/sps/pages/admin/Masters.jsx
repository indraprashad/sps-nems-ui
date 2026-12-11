import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAction, useStore } from '../../store/StoreContext';
import { useToast } from '../../components/Toast';
import { setMasterActive, setSortOrder } from '../../actions/masters';
import { MASTER_TYPES, label, options } from '../../lib/masters';
import { cls, fmtDate, fmtDateTime } from '../../lib/utils';
import { Badge, Button, Card, ConfirmDialog, Input, PageHeader, Select, Table, Tabs } from '../../components/ui';
import { actionLabel } from '../../lib/labels';
import ChangeValues from './ChangeValues';
import MasterFormModal from './MasterFormModal';

export default function Masters() {
  const { db } = useStore();
  const act = useAction();
  const [type, setType] = useState('origin');
  const [tab, setTab] = useState('values');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [parent, setParent] = useState('');
  const [modal, setModal] = useState(null);
  const [confirmToggle, setConfirmToggle] = useState(null);
  const inUse = (m) => db.enquiries.filter((e) => Object.values(e).includes(m.id)).length;
  const toast = useToast();
  const ruleDriven = (m) => !!m?.code && ['origin', 'actionType', 'role'].includes(m.type);
  const toggle = () => {
    const m = confirmToggle;
    const res = act(setMasterActive, [m.id, !m.active], m.active ? 'Deactivated' : 'Activated');
    if (res.ok && res.result) toast(`Deactivated. Note: ${res.result}`, 'amber');
    setConfirmToggle(null);
  };

  const rows = db.masters
    .filter((m) => m.type === type && (!q || m.name.toLowerCase().includes(q.toLowerCase()))
      && (!status || (status === 'active' ? m.active : !m.active)) && (!parent || m.parentId === parent))
    .sort((a, b) => Number(b.active) - Number(a.active) || a.sortOrder - b.sortOrder);
  const log = db.audit.filter((a) => a.entity === 'master');
  const count = (t) => db.masters.filter((m) => m.type === t && m.active).length;

  return (
    <div>
      <PageHeader title="Master Management" subtitle="No hard deletes. Changing a value creates a new one and deactivates the old one; every change is logged." />
      <Tabs label="Master views" value={tab} onChange={setTab} tabs={[{ value: 'values', label: 'Master data' }, { value: 'log', label: 'Change log', count: log.length }]} />
      {tab === 'log' ? (
        <Card bodyClass="">
          <Table label="Master data change log" rows={log} empty="No master data changes yet" columns={[
            { key: 'at', label: 'When', render: (a) => fmtDateTime(a.at) },
            { key: 'u', label: 'User', render: (a) => a.userName },
            { key: 'a', label: 'Action', render: (a) => <span className="text-xs">{actionLabel(a.action)}</span> },
            { key: 'd', label: 'Detail', render: (a) => a.detail },
            { key: 'b', label: 'Previous', render: (a) => <ChangeValues value={a.before} /> },
            { key: 'n', label: 'New', render: (a) => <ChangeValues value={a.after} /> },
          ]} />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <Card title="Master type" bodyClass="p-2">
            {MASTER_TYPES.map((t) => (
              <button key={t.key} type="button" onClick={() => { setType(t.key); setParent(''); }}
                aria-pressed={type === t.key} className={cls('flex min-h-9 w-full items-center justify-between rounded-md px-3 py-1.5 text-left text-sm focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none', type === t.key ? 'bg-emerald-50 font-medium text-emerald-800' : 'text-slate-700 hover:bg-slate-50')}>
                {t.label}<span className="text-xs text-slate-600">{count(t.key)}<span className="sr-only"> active values</span></span>
              </button>
            ))}
          </Card>
          <Card title={MASTER_TYPES.find((t) => t.key === type).label} actions={<Button size="sm" icon={Plus} onClick={() => setModal({})}>Add value</Button>} bodyClass="">
            <div className="flex flex-wrap gap-3 p-4">
              <Input className="max-w-xs" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} />
              <Select className="max-w-[160px]" options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" />
              {type === 'subcategory' && <Select className="max-w-[200px]" options={options(db, 'category')} value={parent} onChange={(e) => setParent(e.target.value)} placeholder="All categories" />}
            </div>
            <Table label={`${MASTER_TYPES.find((t) => t.key === type).label} values`} rows={rows} rowClass={(m) => (!m.active ? 'bg-slate-50 text-slate-600' : '')} columns={[
              { key: 'name', label: 'Name', render: (m) => <span>{m.name}{m.replacedBy && <span className="block text-xs text-slate-600">replaced by “{label(db, m.replacedBy)}”</span>}</span> },
              ...(type === 'subcategory' ? [{ key: 'p', label: 'Category', render: (m) => label(db, m.parentId) }] : []),
              { key: 'code', label: 'Code', render: (m) => <span className="font-mono text-xs">{m.code || '—'}</span> },
              { key: 'eff', label: 'Effective', render: (m) => <span className="text-xs">{fmtDate(m.effectiveFrom)} → {m.effectiveTo ? fmtDate(m.effectiveTo) : 'open'}</span> },
              { key: 'ord', label: 'Order', render: (m) => <Input type="number" aria-label={`Display order for ${m.name}`} className="w-20 py-1 text-xs" defaultValue={m.sortOrder} onBlur={(e) => Number(e.target.value) !== m.sortOrder && act(setSortOrder, [m.id, e.target.value], 'Order updated')} /> },
              { key: 's', label: 'Status', render: (m) => <Badge tone={m.active ? 'green' : 'gray'}>{m.active ? 'Active' : 'Inactive'}</Badge> },
              { key: 'a', label: '', render: (m) => (
                <div className="flex justify-end gap-1">
                  {m.active && <Button size="sm" variant="secondary" onClick={() => setModal({ record: m })}>Replace…</Button>}
                  <Button size="sm" variant={m.active ? 'ghost' : 'secondary'} onClick={() => setConfirmToggle(m)}>{m.active ? 'Deactivate…' : 'Activate…'}</Button>
                </div>
              ) },
            ]} />
          </Card>
        </div>
      )}
      {modal && <MasterFormModal type={type} record={modal.record} onClose={() => setModal(null)} />}
      <ConfirmDialog open={!!confirmToggle} tone={confirmToggle?.active ? 'danger' : 'primary'}
        title={`${confirmToggle?.active ? 'Deactivate' : 'Activate'} “${confirmToggle?.name ?? ''}”?`}
        confirmLabel={confirmToggle?.active ? 'Deactivate value' : 'Activate value'}
        message={confirmToggle?.active
          ? `It will no longer appear in drop-downs for new records. Saved enquiries keep this label. Nothing is deleted.${ruleDriven(confirmToggle) ? ` Warning: code “${confirmToggle.code}” drives system rules, so records can no longer use them with this value. The last active value of a type cannot be deactivated.` : ''}`
          : 'It will appear in drop-downs for new records again.'}
        rows={confirmToggle ? [['Master type', MASTER_TYPES.find((t) => t.key === confirmToggle.type)?.label], ['Code', confirmToggle.code || '—'], ['Used by enquiries', String(inUse(confirmToggle))]] : []}
        onConfirm={toggle} onCancel={() => setConfirmToggle(null)} />
    </div>
  );
}
