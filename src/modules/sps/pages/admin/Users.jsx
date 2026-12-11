import { useState } from 'react';
import { RefreshCw, Send, UserPlus } from 'lucide-react';
import { useAction, useStore } from '../../store/StoreContext';
import { useToast } from '../../components/Toast';
import { resendActivation, retryZestQueue, setUserStatus } from '../../actions/users';
import { runZestReverify } from '../../actions/zestReverify';
import { ROLE_LABEL, can } from '../../lib/permissions';
import { revealContact } from '../../actions/userContacts';
import { MaskedContact } from '../../components/common/MaskedContact';
import { fmtDateTime } from '../../lib/utils';
import { Alert, Badge, Button, Card, ConfirmDialog, Input, PageHeader, Select, Table } from '../../components/ui';
import UserFormModal from './UserFormModal';

const STATUS_TONE = { ACTIVE: 'green', PENDING: 'amber', INACTIVE: 'gray', SUSPENDED: 'red' };
const STATUS_LABEL = { ACTIVE: 'Active', PENDING: 'Pending Activation', INACTIVE: 'Inactive', SUSPENDED: 'Suspended' };

export default function Users() {
  const { db, me } = useStore();
  const act = useAction();
  const toast = useToast();
  const [modal, setModal] = useState(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [revealed, setRevealed] = useState({});
  const [confirmDeact, setConfirmDeact] = useState(null);
  const reveal = (u) => { if (act(revealContact, [u.id]).ok) setRevealed({ ...revealed, [u.id]: true }); };
  const deactivate = () => { act(setUserStatus, [confirmDeact.id, 'INACTIVE'], 'Account deactivated; history retained'); setConfirmDeact(null); };

  const rows = db.users.filter((u) => (!status || u.status === status)
    && (!q || [u.name, u.empId, u.email].some((v) => v.toLowerCase().includes(q.toLowerCase()))));
  const close = (outcome) => {
    setModal(null);
    if (outcome === 'registered') toast('User registered — activation link sent (see Outbox)', 'green');
    if (outcome === 'queued') toast('ZESt unavailable — registration queued for retry', 'amber');
  };
  const reverify = () => {
    const res = act(runZestReverify);
    if (res.ok) { const s = res.result; toast(`Checked ${s.checked}: ${s.updated} updated, ${s.suspended} suspended, ${s.disabled} disabled (unused ${db.settings.inactiveDisableDays}+ days)`, 'green'); }
  };

  return (
    <div>
      <PageHeader title="User Management" subtitle="Employee details come from ZESt. New accounts start as Pending Activation."
        actions={<>
          <Button variant="secondary" icon={RefreshCw} onClick={reverify}>Run ZESt re-verification</Button>
          <Button icon={UserPlus} onClick={() => setModal({})}>Register user</Button>
        </>} />
      {!db.settings.zestAvailable && <Alert tone="amber" className="mb-4">ZESt is marked unavailable in System Settings (demo toggle). Lookups fail and registrations are queued.</Alert>}
      {db.zestQueue.length > 0 && (
        <Card className="mb-4" title={`Queued registrations (${db.zestQueue.length})`} actions={<Button size="sm" onClick={() => act(retryZestQueue, [], 'Queue processed')}>Retry now</Button>}>
          <ul className="text-sm text-slate-700">{db.zestQueue.map((x) => <li key={x.id}>Employee ID {x.form.empId} · {x.form.email} · attempts {x.attempts}{x.lastError && ` · ${x.lastError}`}</li>)}</ul>
        </Card>
      )}
      <Card className="mb-4">
        <div className="flex flex-wrap gap-3">
          <Input className="max-w-xs" placeholder="Search name, Employee ID, email" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select className="max-w-[200px]" options={Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))} value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" />
        </div>
      </Card>
      <Card bodyClass="">
        <Table label="Users" rows={rows} columns={[
          { key: 'n', label: 'Employee', render: (u) => <div><div className="font-medium">{u.name}{u.id === me.id && ' (you)'}</div><div className="text-xs text-slate-600">{u.empId} · {u.designation}</div></div> },
          { key: 'c', label: 'Contact', render: (u) => <MaskedContact user={u} revealed={!!revealed[u.id] || u.id === me.id} canReveal={can(me, 'users')} onReveal={() => reveal(u)} /> },
          { key: 'r', label: 'Roles', render: (u) => <div className="flex flex-wrap gap-1">{u.roles.map((r) => <Badge key={r} tone="blue">{ROLE_LABEL[r]}</Badge>)}{u.tradeCleared && <Badge tone="violet">Trade-cleared</Badge>}</div> },
          { key: 's', label: 'Status', render: (u) => <Badge tone={STATUS_TONE[u.status]}>{STATUS_LABEL[u.status]}</Badge> },
          { key: 'l', label: 'Last sign-in', render: (u) => <span className="text-xs">{u.lastLoginAt ? `${fmtDateTime(u.lastLoginAt)}` : '—'}</span> },
          { key: 'a', label: '', render: (u) => (
            <div className="flex flex-wrap justify-end gap-1">
              <Button size="sm" variant="secondary" onClick={() => setModal({ user: u })}>Edit</Button>
              {u.status === 'PENDING' && <Button size="sm" variant="secondary" icon={Send} onClick={() => act(resendActivation, [u.id], 'New activation link sent; earlier links invalidated')}>Resend link</Button>}
              {u.activatedAt && u.id !== me.id && u.status === 'ACTIVE' && <Button size="sm" variant="danger" onClick={() => setConfirmDeact(u)}>Deactivate…</Button>}
              {u.activatedAt && u.id !== me.id && u.status !== 'ACTIVE' && <Button size="sm" onClick={() => act(setUserStatus, [u.id, 'ACTIVE'], 'Account activated')}>Activate</Button>}
            </div>
          ) },
        ]} />
      </Card>
      {modal && <UserFormModal user={modal.user} onClose={close} />}
      <ConfirmDialog open={!!confirmDeact} tone="danger" title={`Deactivate ${confirmDeact?.name ?? ''}?`} confirmLabel="Deactivate account"
        message="The user will no longer be able to sign in. Their records and audit history are kept, and the account can be activated again later."
        rows={confirmDeact ? [['Employee ID', confirmDeact.empId], ['Designation', confirmDeact.designation], ['Roles', confirmDeact.roles.map((x) => ROLE_LABEL[x]).join(', ')], ['Last sign-in', confirmDeact.lastLoginAt ? fmtDateTime(confirmDeact.lastLoginAt) : 'Never']] : []}
        onConfirm={deactivate} onCancel={() => setConfirmDeact(null)} />
    </div>
  );
}
