import { useState, useEffect } from 'react';
import { Modal, Inp, Sel, Btn, Field } from './ui';
import { ROLES, DZONGKHAGS, EMPTY_FORM, JURISDICTION_SCOPED_ROLES } from '../userConstants';
import { useDzongkhags } from '../../../../hooks/useDzongkhags';
import { getUserDzongkhags } from '../../../../services/userServices';

const UserFormModal = ({ open, onClose, editingUser, onSave, onToggleStatus, isSaving = false, isToggling = false }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [jurisdictionIds, setJurisdictionIds] = useState([]);
  const [loadingJurisdiction, setLoadingJurisdiction] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(editingUser
      ? {
        username: editingUser.username ?? '',
        full_name: editingUser.full_name ?? '',
        email: editingUser.email ?? '',
        employee_id: editingUser.employee_id ?? '',
        role: editingUser.role ?? 'inspector',
        dzongkhag: editingUser.dzongkhag ?? 'Thimphu',
        office: editingUser.office ?? '',
        phone: editingUser.phone ?? '',
      }
      : EMPTY_FORM
    );
  }, [open, editingUser]);

  const allDzongkhags = useDzongkhags(open);

  useEffect(() => {
    if (!open || !editingUser) { setJurisdictionIds([]); return; }
    let ignore = false;
    setLoadingJurisdiction(true);
    getUserDzongkhags(editingUser.id)
      .then(res => {
        if (ignore) return;
        const raw = res.data?.dzongkhags ?? [];
        setJurisdictionIds(raw.map(d => d.id));
      })
      .catch(() => { if (!ignore) setJurisdictionIds([]); })
      .finally(() => { if (!ignore) setLoadingJurisdiction(false); });
    return () => { ignore = true; };
  }, [open, editingUser]);

  const set = key => val => setForm(f => ({ ...f, [key]: val }));

  const toggleJurisdiction = id => setJurisdictionIds(ids =>
    ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]
  );

  const isDeactivated = editingUser && !editingUser.is_active;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  const isPhoneValid = !form.phone || /^\d{8}$/.test(form.phone);
  const isValid = form.full_name.trim() && isEmailValid && form.username.trim() && isPhoneValid;
  const isJurisdictionScoped = JURISDICTION_SCOPED_ROLES.includes(form.role);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingUser ? 'Edit User' : 'Add User'}
      footer={
        <>
          <div>
            {editingUser && (
              <Btn
                variant={editingUser.is_active ? 'danger' : 'success'}
                loading={isToggling}
                onClick={() => onToggleStatus(editingUser)}
              >
                {editingUser.is_active ? 'Deactivate' : 'Activate'}
              </Btn>
            )}
          </div>
          <div className="flex gap-2">
            <Btn variant="outline" disabled={isSaving || isToggling} onClick={onClose}>Cancel</Btn>
            <Btn
              loading={isSaving}
              disabled={!isValid || isDeactivated}
              onClick={() => onSave(form, isJurisdictionScoped ? jurisdictionIds : undefined)}
            >
              {editingUser ? 'Update' : 'Create'}
            </Btn>
          </div>
        </>
      }
    >
      <Field label="Username" required>
        <Inp
          placeholder="e.g. tashi.dorji"
          value={form.username}
          disabled={isDeactivated}
          onChange={e => set('username')(e.target.value)}
        />
      </Field>
      <Field label="Full Name" required>
        <Inp
          placeholder="e.g. Tashi Dorji"
          value={form.full_name}
          disabled={isDeactivated}
          onChange={e => set('full_name')(e.target.value)}
        />
      </Field>
      <Field label="Email" required>
        <Inp
          type="email"
          placeholder="e.g. tashi@bfda.gov.bt"
          value={form.email}
          disabled={!!editingUser}
          onChange={e => set('email')(e.target.value)}
        />
      </Field>
      <Field label="Employee ID">
        <Inp
          placeholder="e.g. BFDA-00123"
          value={form.employee_id}
          disabled={isDeactivated}
          onChange={e => set('employee_id')(e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Role">
          <Sel value={form.role} onChange={set('role')} disabled={isDeactivated} className="w-full">
            {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </Sel>
        </Field>
        <Field label="Dzongkhag">
          <Sel value={form.dzongkhag} onChange={set('dzongkhag')} disabled={isDeactivated} className="w-full">
            {DZONGKHAGS.map(d => <option key={d} value={d}>{d}</option>)}
          </Sel>
        </Field>
      </div>
      {isJurisdictionScoped && (
        <Field label="Jurisdiction (assigned Dzongkhags)">
          {loadingJurisdiction ? (
            <div className="text-xs text-gray-400">Loading jurisdiction…</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto border border-gray-100 rounded-lg p-2">
              {allDzongkhags.map(d => (
                <label key={d.id} className="flex items-center gap-1.5 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={jurisdictionIds.includes(d.id)}
                    disabled={isDeactivated}
                    onChange={() => toggleJurisdiction(d.id)}
                  />
                  {d.name}
                </label>
              ))}
            </div>
          )}
          <p className="text-[11px] text-gray-400 mt-1">
            Data (farms/assessments) will be scoped to these jurisdictions for this user.
          </p>
        </Field>
      )}
      <Field label="Office">
        <Inp
          placeholder="e.g. Thimphu District Office"
          value={form.office}
          disabled={isDeactivated}
          onChange={e => set('office')(e.target.value)}
        />
      </Field>
      <Field label="Phone">
        <Inp
          placeholder="17xxxxxx"
          maxLength={8}
          value={form.phone}
          disabled={isDeactivated}
          onChange={e => set('phone')(e.target.value)}
        />
        {form.phone && !isPhoneValid && (
          <p className="text-xs text-red-400 mt-1">Must be exactly 8 digits</p>
        )}
      </Field>
    </Modal>
  );
};

export default UserFormModal;
