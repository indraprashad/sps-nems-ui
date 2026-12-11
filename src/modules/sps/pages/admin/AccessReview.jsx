import { useState } from 'react';
import { CheckCircle2, UserX } from 'lucide-react';
import { useAction, useStore } from '../../store/StoreContext';
import { closeAccessReview, decideAccess, startAccessReview } from '../../actions/access';
import { ROLE_LABEL } from '../../lib/permissions';
import { daysSince, fmtDate, fmtDateTime } from '../../lib/utils';
import { Alert, Badge, Button, Card, ConfirmDialog, Field, Input, PageHeader, Table, Textarea } from '../../components/ui';

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

/** Periodic access review (NFR 1.2.3f): a Manager confirms or revokes every account's access. */
export default function AccessReview() {
  const { db, me } = useStore();
  const act = useAction();
  const [due, setDue] = useState(inDays(14));
  const [revoking, setRevoking] = useState(null);
  const [note, setNote] = useState('');
  const open = db.accessReviews.find((r) => !r.closedAt);
  const users = db.users.filter((u) => u.status !== 'PENDING');
  const name = (id) => db.users.find((u) => u.id === id)?.name || '—';

  const decision = (u) => open?.decisions[u.id];
  const confirmRevoke = () => {
    const res = act(decideAccess, [open.id, revoking.id, 'REVOKE', note], 'Access revoked and logged');
    if (res.ok) { setRevoking(null); setNote(''); }
  };

  return (
    <div>
      <PageHeader title="Access Review" subtitle="Confirm that every account still needs its roles. Revoking deactivates the account. Every decision is audited." />
      {!open ? (
        <Card title="Start a review" className="mb-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Complete by"><Input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
            <Button onClick={() => act(startAccessReview, [due], 'Access review started')}>Start access review</Button>
          </div>
          <p className="mt-2 text-xs text-slate-600">Recommended every 6 months, and whenever staff change roles.</p>
        </Card>
      ) : (
        <Alert tone={open.dueDate < new Date().toISOString().slice(0, 10) ? 'red' : 'blue'} className="mb-4">
          Review started {fmtDateTime(open.startedAt)} by {name(open.startedBy)} · due {fmtDate(open.dueDate)} ·{' '}
          {Object.keys(open.decisions).length} of {users.filter((u) => u.id !== open.startedBy).length} decided.
          You cannot review your own account; another Manager must.
          <Button size="sm" className="ml-3" onClick={() => act(closeAccessReview, [open.id], 'Access review closed')}>Close review</Button>
        </Alert>
      )}
      <Card bodyClass="">
        <Table label="Accounts under review" rows={users} columns={[
          { key: 'n', label: 'User', render: (u) => <div><div className="font-medium text-slate-900">{u.name}</div><div className="text-xs text-slate-600">{u.empId} · {u.designation}</div></div> },
          { key: 'r', label: 'Roles', render: (u) => <div className="flex flex-wrap gap-1">{u.roles.map((r) => <Badge key={r} tone="blue">{ROLE_LABEL[r]}</Badge>)}{u.tradeCleared && <Badge tone="violet">Trade-cleared</Badge>}</div> },
          { key: 's', label: 'Status', render: (u) => <Badge tone={u.status === 'ACTIVE' ? 'green' : 'gray'}>{u.status}</Badge> },
          { key: 'l', label: 'Last sign-in', render: (u) => (u.lastLoginAt ? <span className={daysSince(u.lastLoginAt) > 60 ? 'text-amber-800' : ''}>{fmtDate(u.lastLoginAt)} ({daysSince(u.lastLoginAt)} days)</span> : 'Never') },
          { key: 'd', label: 'Decision', render: (u) => {
            const d = decision(u);
            if (!open) return '—';
            if (d) return <span className="text-xs"><Badge tone={d.decision === 'REVOKE' ? 'red' : 'green'}>{d.decision === 'REVOKE' ? 'Revoked' : 'Confirmed'}</Badge> {name(d.by)} · {fmtDateTime(d.at)}{d.note && ` · ${d.note}`}</span>;
            if (u.id === me.id) return <span className="text-xs text-slate-600">Another Manager must review you</span>;
            return (
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => act(decideAccess, [open.id, u.id, 'CONFIRM'], `Access confirmed for ${u.name}`)}>Confirm</Button>
                <Button size="sm" variant="danger" icon={UserX} onClick={() => setRevoking(u)}>Revoke</Button>
              </div>
            );
          } },
        ]} />
      </Card>
      {db.accessReviews.filter((r) => r.closedAt).length > 0 && (
        <Card title="Completed reviews" className="mt-4">
          <ul className="text-sm text-slate-700">
            {db.accessReviews.filter((r) => r.closedAt).map((r) => (
              <li key={r.id}>{fmtDate(r.startedAt)} → closed {fmtDate(r.closedAt)} · {Object.values(r.decisions).filter((d) => d.decision === 'REVOKE').length} revoked, {Object.values(r.decisions).filter((d) => d.decision === 'CONFIRM').length} confirmed</li>
            ))}
          </ul>
        </Card>
      )}
      <ConfirmDialog open={!!revoking} title={`Revoke access for ${revoking?.name}?`} tone="danger" confirmLabel="Revoke access"
        message="The account will be deactivated immediately. Records they created are kept." onConfirm={confirmRevoke} onCancel={() => setRevoking(null)}>
        <Field label="Reason" required><Textarea value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </ConfirmDialog>
    </div>
  );
}
