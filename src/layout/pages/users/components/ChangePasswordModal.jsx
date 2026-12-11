import { useState, useContext } from 'react';
import { Modal, Btn, Field } from './ui';
import PasswordInput from '../../../../components/PasswordInput';
import { DispatchContext } from '../../../../store';
import { logout } from '../../../../services/authServices';
import { SNACKBAR_OPEN } from '../../../../reducers';

const EMPTY = { current_password: '', new_password: '', confirm_password: '' };

const ChangePasswordModal = ({ open, onClose, onSuccess }) => {
  const dispatch = useContext(DispatchContext);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleClose = () => {
    setForm(EMPTY);
    setError('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!form.current_password || !form.new_password || !form.confirm_password) {
      setError('All fields are required.');
      return;
    }
    if (form.new_password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (form.new_password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSuccess({ current_password: form.current_password, new_password: form.new_password });
    } catch {
      setSaving(false);
      return;
    }
    setForm(EMPTY);
    dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: 'success', message: 'Password updated. Please sign in again.' } });
    await logout(dispatch).catch(() => { });
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Change Password"
      footer={
        <div className="flex gap-2 ml-auto">
          <Btn variant="outline" disabled={saving} onClick={handleClose}>Cancel</Btn>
          <Btn loading={saving} onClick={handleSubmit}>Update Password</Btn>
        </div>
      }
    >
      <form onSubmit={e => { e.preventDefault(); handleSubmit(); }} autoComplete="on">
        <input type="text" autoComplete="username" className="hidden" aria-hidden="true" tabIndex={-1} readOnly />
        <Field label="Current Password">
          <PasswordInput
            value={form.current_password}
            onChange={set('current_password')}
            placeholder="Enter current password"
            autoComplete="current-password"
          />
        </Field>
        <Field label="New Password">
          <PasswordInput
            value={form.new_password}
            onChange={set('new_password')}
            placeholder="Min. 8 characters"
            autoComplete="new-password"
          />
        </Field>
        <Field label="Confirm New Password">
          <PasswordInput
            value={form.confirm_password}
            onChange={set('confirm_password')}
            placeholder="Re-enter new password"
            autoComplete="new-password"
          />
        </Field>
        {error && (
          <p className="text-xs text-red-500 mt-1">{error}</p>
        )}
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  );
};

export default ChangePasswordModal;
