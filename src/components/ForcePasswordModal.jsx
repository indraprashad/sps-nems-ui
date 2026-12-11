import { useState, useContext } from 'react';
import { CheckCircle2, AlertCircle, ShieldAlert } from 'lucide-react';
import { DispatchContext } from '../store/index.js';
import { changePassword } from '../services/userServices';
import { logout } from '../services/authServices';
import { SNACKBAR_OPEN } from '../reducers/index.js';
import { Btn, Modal } from './ui';
import PasswordInput from './PasswordInput';
import PasswordStrengthMeter from './PasswordStrengthMeter';

const ForcePasswordModal = ({ open, onClose, onPasswordChanged, required = false }) => {
  const dispatch = useContext(DispatchContext);
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleClose = () => {
    setForm({ current_password: '', new_password: '', confirm_password: '' });
    setError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.current_password) { setError('Current password is required.'); return; }
    if (form.new_password.length < 8) { setError('New password must be at least 8 characters.'); return; }
    if (form.new_password !== form.confirm_password) { setError('Passwords do not match.'); return; }
    setError('');
    setSaving(true);
    try {
      await changePassword({ current_password: form.current_password, new_password: form.new_password });
    } catch {
      setSaving(false);
      return;
    }
    onPasswordChanged();
    dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: 'success', message: 'Password updated. Please sign in again.' } });
    await logout(dispatch).catch(() => { });
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Change Your Password"
      subtitle="We recommend changing your password on first login."
      headerIcon={
        <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
          <ShieldAlert className="w-4.5 h-4.5 text-amber-600" />
        </div>
      }
      zIndexTier="top"
      preventBackdropClose={required}
      showCloseButton={!required}
    >
      <form onSubmit={handleSubmit} autoComplete="on" className="space-y-4">
        <input type="text" autoComplete="username" className="hidden" readOnly />

        <div className="space-y-1">
          <label htmlFor="force-current-password" className="block text-xs font-semibold text-gray-500">Current Password</label>
          <PasswordInput
            id="force-current-password"
            value={form.current_password}
            onChange={set('current_password')}
            placeholder="Enter your current password"
            autoComplete="current-password"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="force-new-password" className="block text-xs font-semibold text-gray-500">New Password</label>
          <PasswordInput
            id="force-new-password"
            value={form.new_password}
            onChange={e => { set('new_password')(e); setError(''); }}
            placeholder="Min. 8 characters"
            autoComplete="new-password"
          />
          <PasswordStrengthMeter password={form.new_password} />
        </div>

        <div className="space-y-1">
          <label htmlFor="force-confirm-password" className="block text-xs font-semibold text-gray-500">Confirm New Password</label>
          <PasswordInput
            id="force-confirm-password"
            value={form.confirm_password}
            onChange={e => { set('confirm_password')(e); setError(''); }}
            placeholder="Re-enter new password"
            autoComplete="new-password"
          />
          {form.confirm_password && (
            <div className="flex items-center gap-1.5 mt-1">
              {form.confirm_password === form.new_password
                ? <><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /><span className="text-xs font-semibold text-emerald-600">Passwords match</span></>
                : <><AlertCircle className="w-3.5 h-3.5 text-red-500" /><span className="text-xs font-semibold text-red-500">Passwords do not match</span></>}
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span className="text-xs text-red-600">{error}</span>
          </div>
        )}

        <div className="flex gap-2 pt-1">
          {!required && (
            <Btn type="button" variant="outline" className="flex-1 justify-center" disabled={saving} onClick={handleClose}>
              Skip for now
            </Btn>
          )}
          <Btn loading={saving} className={required ? 'w-full justify-center' : 'flex-1 justify-center'}>
            Update Password
          </Btn>
        </div>
      </form>
    </Modal>
  );
};

export default ForcePasswordModal;
