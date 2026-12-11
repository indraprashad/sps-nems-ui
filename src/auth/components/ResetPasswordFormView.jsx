import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { INPUT_STYLE, PRIMARY_BTN, ICON_STYLE } from '../resetPasswordStyles';

const ResetPasswordFormView = ({ isMobile, newPassword, setNewPassword, confirmPassword, setConfirmPassword, showNew, setShowNew, showConfirm, setShowConfirm, loading, error, onSubmit, onBack }) => {
  const strength = (() => {
    if (!newPassword) return null;
    if (newPassword.length < 6) return { label: 'Weak', color: '#ef4444', width: '30%' };
    if (newPassword.length < 10 || !/[A-Z]/.test(newPassword) || !/\d/.test(newPassword))
      return { label: 'Fair', color: '#f59e0b', width: '60%' };
    return { label: 'Strong', color: '#22c55e', width: '100%' };
  })();

  return (
    <form onSubmit={onSubmit} style={{ width: '100%' }}>
      <h2 style={{ fontSize: isMobile ? '24px' : '28px', fontWeight: '800', color: '#111827', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
        Set new password
      </h2>
      <p style={{ color: '#6b7280', fontSize: '14px', margin: '0 0 28px', lineHeight: '1.5' }}>Must be at least 8 characters</p>

      <div style={{ position: 'relative', marginBottom: '14px' }}>
        <Lock size={17} color="#9ca3af" style={ICON_STYLE} />
        <input type={showNew ? 'text' : 'password'} placeholder="New password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required autoComplete="new-password" style={INPUT_STYLE}
          onFocus={e => { e.target.style.borderColor = '#1A4734'; e.target.style.boxShadow = '0 0 0 3px rgba(26,71,52,0.08)'; }}
          onBlur={e => { e.target.style.borderColor = '#e5e7eb'; e.target.style.boxShadow = 'none'; }}
        />
        <button type="button" onClick={() => setShowNew(p => !p)} aria-label={showNew ? 'Hide password' : 'Show password'}
          style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}>
          {showNew ? <EyeOff size={17} color="#9ca3af" /> : <Eye size={17} color="#9ca3af" />}
        </button>
      </div>

      {strength && (
        <div style={{ marginBottom: '14px' }}>
          <div style={{ height: '4px', backgroundColor: '#f3f4f6', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: strength.width, backgroundColor: strength.color, borderRadius: '2px', transition: 'width 0.3s ease, background-color 0.3s ease' }} />
          </div>
          <span style={{ fontSize: '11px', color: strength.color, fontWeight: '600', marginTop: '4px', display: 'block' }}>{strength.label}</span>
        </div>
      )}

      <div style={{ position: 'relative', marginBottom: '8px' }}>
        <Lock size={17} color="#9ca3af" style={ICON_STYLE} />
        <input type={showConfirm ? 'text' : 'password'} placeholder="Confirm new password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required autoComplete="new-password"
          style={{ ...INPUT_STYLE, borderColor: confirmPassword && confirmPassword !== newPassword ? '#ef4444' : '#e5e7eb' }}
          onFocus={e => { if (!confirmPassword || confirmPassword === newPassword) { e.target.style.borderColor = '#1A4734'; e.target.style.boxShadow = '0 0 0 3px rgba(26,71,52,0.08)'; } }}
          onBlur={e => { e.target.style.borderColor = confirmPassword && confirmPassword !== newPassword ? '#ef4444' : '#e5e7eb'; e.target.style.boxShadow = 'none'; }}
        />
        <button type="button" onClick={() => setShowConfirm(p => !p)} aria-label={showConfirm ? 'Hide password' : 'Show password'}
          style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}>
          {showConfirm ? <EyeOff size={17} color="#9ca3af" /> : <Eye size={17} color="#9ca3af" />}
        </button>
      </div>

      {confirmPassword && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}>
          {confirmPassword === newPassword
            ? <><CheckCircle2 size={13} color="#22c55e" /><span style={{ fontSize: '12px', color: '#22c55e', fontWeight: '600' }}>Passwords match</span></>
            : <><AlertCircle size={13} color="#ef4444" /><span style={{ fontSize: '12px', color: '#ef4444', fontWeight: '600' }}>Passwords do not match</span></>}
        </div>
      )}

      {error && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '10px 12px', marginBottom: '16px' }}>
          <AlertCircle size={15} color="#ef4444" style={{ flexShrink: 0, marginTop: '1px' }} />
          <span style={{ fontSize: '13px', color: '#dc2626' }}>{error}</span>
        </div>
      )}

      <button type="submit" disabled={loading} style={{ ...PRIMARY_BTN, opacity: loading ? 0.75 : 1, cursor: loading ? 'not-allowed' : 'pointer', marginTop: '4px' }}
        onMouseEnter={e => { if (!loading) e.currentTarget.style.backgroundColor = '#235c42'; }}
        onMouseLeave={e => { if (!loading) e.currentTarget.style.backgroundColor = '#1A4734'; }}>
        {loading ? 'Updating password…' : 'Reset Password'}
      </button>

      <div style={{ textAlign: 'center', marginTop: '20px' }}>
        <button type="button" onClick={onBack}
          style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '13px', fontWeight: '500', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <ArrowLeft size={13} /> Back to Sign In
        </button>
      </div>
    </form>
  );
};

export default ResetPasswordFormView;
