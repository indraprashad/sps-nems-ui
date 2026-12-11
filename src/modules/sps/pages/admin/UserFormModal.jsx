import { useState } from 'react';
import { Search } from 'lucide-react';
import { Alert, Button, Field, Input, Modal } from '../../components/ui';
import { useAction, useStore } from '../../store/StoreContext';
import { registerUser, updateUser, zestLookup } from '../../actions/users';
import { activeOf } from '../../lib/masters';
import { INCOMPATIBLE, ROLE_LABEL } from '../../lib/permissions';
import useStepUp from '../../components/useStepUp';

/** Register (ZESt lookup → contact → roles) or edit a user (FRD 5.2.2.1). */
export default function UserFormModal({ user, onClose }) {
  const { db, me, run } = useStore();
  const act = useAction();
  const [stepUpModal, requireStepUp] = useStepUp();
  const [empId, setEmpId] = useState(user?.empId || '');
  const [emp, setEmp] = useState(user || null);
  const [lookupMsg, setLookupMsg] = useState('');
  const [f, setF] = useState({ email: user?.email || '', contact: user?.contact || '', roles: user?.roles || [], tradeCleared: !!user?.tradeCleared });
  const [errors, setErrors] = useState({});
  const self = user?.id === me.id;
  // Live checks as the user types (NFR 1.3.4a); the action re-validates on submit.
  const live = {
    ...(f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) ? { email: 'Enter a valid email address, e.g. name@bfda.gov.bt' } : {}),
    ...(f.contact && f.contact.length !== 8 ? { contact: `Contact number must be 8 digits (${f.contact.length} entered)` } : {}),
  };
  const shown = { ...errors, ...live };
  const roles = activeOf(db, 'role');

  const lookup = () => {
    setLookupMsg(''); setEmp(null);
    try {
      const r = run(zestLookup, empId.trim());
      if (r.unavailable) setLookupMsg('ZESt is unavailable. You can still submit — the registration will be queued and retried. Manual entry is not allowed.');
      else setEmp(r.employee);
    } catch (e) {
      setLookupMsg(e.message);
    }
  };
  const toggleRole = (code) => setF({ ...f, roles: f.roles.includes(code) ? f.roles.filter((r) => r !== code) : [...f.roles, code] });

  const submit = () => {
    if (!user) {
      const res = act(registerUser, [{ ...f, empId: empId.trim() }]);
      if (res.ok) { onClose(res.result.queued ? 'queued' : 'registered'); return; }
      setErrors(res.error.fields || {});
      return;
    }
    const sensitive = f.email !== user.email || f.roles.some((r) => !user.roles.includes(r));
    const doIt = () => {
      const res = act(updateUser, [user.id, f], 'User updated');
      if (res.ok) onClose(); else setErrors(res.error.fields || {});
    };
    if (sensitive) requireStepUp(f.email !== user.email ? 'change an email address' : 'grant a role', doIt);
    else doIt();
  };

  const zestDown = lookupMsg.startsWith('ZESt is unavailable');
  return (
    <Modal open wide onClose={() => onClose()} title={user ? `Edit ${user.name}` : 'Register user'}
      footer={<><Button variant="secondary" onClick={() => onClose()}>Cancel</Button>
        <Button onClick={submit} disabled={(!user && !emp && !zestDown) || Object.keys(live).length > 0}>{user ? 'Save' : 'Register'}</Button></>}>
      {!user && (
        <div className="flex items-end gap-2">
          <Field label="Employee ID" required className="flex-1" error={errors.empId}><Input value={empId} onChange={(e) => setEmpId(e.target.value.replace(/\D/g, ''))} placeholder="e.g. 20210455" /></Field>
          <Button variant="secondary" icon={Search} onClick={lookup} disabled={!empId}>Fetch from ZESt</Button>
        </div>
      )}
      {lookupMsg && <Alert tone={zestDown ? 'amber' : 'red'}>{lookupMsg}</Alert>}
      {emp && (
        <div className="grid gap-3 rounded-md bg-slate-50 p-3 sm:grid-cols-2">
          {[['Name', emp.name], ['Agency', emp.agency], ['Division', emp.division], ['Designation', emp.designation]].map(([k, v]) => (
            <Field key={k} label={`${k} (from ZESt)`}><Input value={v} disabled /></Field>
          ))}
          {!user && <p className="text-xs text-slate-600 sm:col-span-2">Verify the ZESt record before proceeding. These fields cannot be edited.</p>}
        </div>
      )}
      {(emp || zestDown) && (
        <>
          {self && <Alert tone="amber">You cannot change your own roles or email address.</Alert>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Email" required error={shown.email}><Input type="email" disabled={self} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Contact number" required error={shown.contact} hint="8 digits"><Input inputMode="numeric" maxLength={8} value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value.replace(/\D/g, '') })} /></Field>
          </div>
          <fieldset aria-describedby="roles-hint" aria-invalid={!!errors.roles}>
            <legend className="mb-1 text-xs font-medium text-slate-700">Roles <span className="text-red-700" aria-hidden="true">*</span><span className="sr-only"> (required)</span></legend>
            <div className="flex flex-wrap gap-4 pt-1">
              {roles.map((r) => (
                <label key={r.id} className="flex min-h-8 items-center gap-1.5 text-sm">
                  <input type="checkbox" disabled={self} checked={f.roles.includes(r.code)} onChange={() => toggleRole(r.code)} /> {r.name}
                </label>
              ))}
            </div>
            {errors.roles
              ? <p id="roles-hint" role="alert" className="mt-1 text-xs text-red-700">{errors.roles}</p>
              : <p id="roles-hint" className="mt-1 text-xs text-slate-600">Incompatible: {INCOMPATIBLE.map(([a, b]) => `${ROLE_LABEL[a]} + ${ROLE_LABEL[b]}`).join('; ')}</p>}
          </fieldset>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.tradeCleared} onChange={(e) => setF({ ...f, tradeCleared: e.target.checked })} />
            Cleared for Trade-sensitive records
          </label>
          {!user && <p className="text-xs text-slate-600">Status is set to <b>Pending Activation</b>. A single-use activation link valid for {db.settings.activationLinkHours} hours is emailed to the user.</p>}
        </>
      )}
      {stepUpModal}
    </Modal>
  );
}
