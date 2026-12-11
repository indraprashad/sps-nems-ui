import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAction, useStore } from '../../store/StoreContext';
import { addDelegation, delegationStatus, revokeDelegation } from '../../actions/access';
import { fmtDate, fmtDateTime, today } from '../../lib/utils';
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Table, Textarea } from '../../components/ui';

const TONE = { ACTIVE: 'green', SCHEDULED: 'blue', EXPIRED: 'gray', REVOKED: 'red' };
const EMPTY = { fromUserId: '', toUserId: '', start: today(), end: '', reason: '', scope: 'All duties', approverId: '' };

/** Delegation records (FRD 5.2.3.2 BL15): who stands in for whom, when, why, and who approved. */
export default function Delegations() {
  const { db, me } = useStore();
  const act = useAction();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const name = (id) => db.users.find((u) => u.id === id)?.name || '—';
  const staff = db.users.filter((u) => u.status === 'ACTIVE').map((u) => ({ value: u.id, label: u.name }));
  const managers = db.users.filter((u) => u.status === 'ACTIVE' && u.roles.includes('MANAGER') && u.id !== f.fromUserId).map((u) => ({ value: u.id, label: u.name }));
  const save = () => {
    const res = act(addDelegation, [f], 'Delegation recorded; the stand-in was notified');
    if (res.ok) { setOpen(false); setF(EMPTY); setErrors({}); } else setErrors(res.error.fields || {});
  };
  return (
    <div>
      <PageHeader title="Delegations" subtitle="Record who acts for someone on leave or training. Delegations are logged and appear in the audit trail."
        actions={<Button icon={Plus} onClick={() => setOpen(true)}>New delegation</Button>} />
      <Card bodyClass="">
        <Table label="Delegations" rows={db.delegations} empty="No delegations recorded" columns={[
          { key: 'f', label: 'Delegated by', render: (d) => name(d.fromUserId) },
          { key: 't', label: 'Stand-in', render: (d) => name(d.toUserId) },
          { key: 'p', label: 'Period', render: (d) => `${fmtDate(d.start)} – ${fmtDate(d.end)}` },
          { key: 'sc', label: 'Scope', render: (d) => d.scope },
          { key: 'r', label: 'Reason', render: (d) => <span className="text-xs">{d.reason}</span> },
          { key: 'a', label: 'Approved by', render: (d) => name(d.approverId) },
          { key: 's', label: 'Status', render: (d) => { const s = delegationStatus(d); return <Badge tone={TONE[s]}>{s.charAt(0) + s.slice(1).toLowerCase()}</Badge>; } },
          { key: 'x', label: '', render: (d) => (['ACTIVE', 'SCHEDULED'].includes(delegationStatus(d))
            ? <Button size="sm" variant="ghost" onClick={() => act(revokeDelegation, [d.id], 'Delegation revoked')}>Revoke</Button>
            : d.revokedAt ? <span className="text-xs text-slate-600">Revoked {fmtDateTime(d.revokedAt)}</span> : null) },
        ]} />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="New delegation"
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save}>Record delegation</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Delegated by" required error={errors.fromUserId}><Select options={staff} value={f.fromUserId} onChange={set('fromUserId')} /></Field>
          <Field label="Stand-in" required error={errors.toUserId}><Select options={staff.filter((s) => s.value !== f.fromUserId)} value={f.toUserId} onChange={set('toUserId')} /></Field>
          <Field label="From" required error={errors.start}><Input type="date" value={f.start} onChange={set('start')} /></Field>
          <Field label="To" required error={errors.end}><Input type="date" value={f.end} onChange={set('end')} /></Field>
          <Field label="Scope"><Select placeholder={null} options={['All duties', 'Enquiry handling only', 'Reopen approvals only', 'User management only'].map((v) => ({ value: v, label: v }))} value={f.scope} onChange={set('scope')} /></Field>
          <Field label="Approved by" error={errors.approverId} hint={f.fromUserId === me.id ? 'Required: another Manager must approve your own delegation' : 'Defaults to you'}>
            <Select options={managers} value={f.approverId} onChange={set('approverId')} placeholder="Me" />
          </Field>
          <Field label="Reason" required error={errors.reason} className="sm:col-span-2"><Textarea value={f.reason} onChange={set('reason')} /></Field>
        </div>
      </Modal>
    </div>
  );
}
