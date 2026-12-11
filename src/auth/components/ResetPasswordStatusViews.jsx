import { CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { PRIMARY_BTN } from '../resetPasswordStyles';

export const NoTokenView = ({ onBack }) => (
  <div style={{ width: '100%', textAlign: 'center' }}>
    <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#fef2f2', border: '2px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
      <AlertCircle size={28} color="#ef4444" />
    </div>
    <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#111827', margin: '0 0 10px' }}>Invalid Link</h2>
    <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: '1.7', margin: '0 0 28px', maxWidth: '280px', marginLeft: 'auto', marginRight: 'auto' }}>
      This password reset link is missing a token or has expired. Please request a new one.
    </p>
    <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#1A4734', fontSize: '14px', fontWeight: '600', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
      <ArrowLeft size={15} /> Back to Sign In
    </button>
  </div>
);

export const SuccessView = ({ countdown, onNavigate }) => (
  <div style={{ width: '100%', textAlign: 'center' }}>
    <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#f0fdf4', border: '2px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
      <CheckCircle2 size={28} color="#1A4734" />
    </div>
    <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#111827', margin: '0 0 10px' }}>Password Updated!</h2>
    <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: '1.7', margin: '0 0 8px' }}>Your password has been reset successfully.</p>
    <p style={{ color: '#9ca3af', fontSize: '13px', margin: '0 0 28px' }}>
      Redirecting to sign in in <strong style={{ color: '#1A4734' }}>{countdown}s</strong>…
    </p>
    <button onClick={onNavigate} style={{ ...PRIMARY_BTN, width: 'auto', padding: '0 28px' }}>
      Go to Sign In
    </button>
  </div>
);
