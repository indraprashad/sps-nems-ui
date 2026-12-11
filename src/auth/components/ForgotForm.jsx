import { Mail, ArrowLeft } from 'lucide-react';
import { INPUT_STYLE, PRIMARY_BTN, ICON_STYLE, focusInput, blurInput, hoverBtn } from '../authStyles.js';

const ResetSent = ({ onBack }) => (
  <div style={{ width: '100%', textAlign: 'center' }}>
    <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#f0fdf4', border: '2px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
      <Mail size={28} color="#1A4734" />
    </div>
    <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#111827', margin: '0 0 10px' }}>Check your email</h2>
    <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: '1.7', margin: '0 0 28px' }}>
      Password reset instructions have been sent to your email address.
    </p>
    <button onClick={onBack}
      style={{ background: 'none', border: 'none', color: '#1A4734', fontSize: '14px', fontWeight: '600', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
    >
      <ArrowLeft size={15} /> Back to Sign In
    </button>
  </div>
);

const ForgotForm = ({ forgotEmail, setForgotEmail, loading, resetSent, error, onSubmit, onBack, isMobile }) => {
  if (resetSent) return <ResetSent onBack={onBack} />;

  return (
    <form onSubmit={onSubmit} style={{ width: '100%' }}>
      <h2 style={{ fontSize: isMobile ? '24px' : '28px', fontWeight: '800', color: '#111827', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
        Reset password
      </h2>
      <p style={{ color: '#6b7280', fontSize: '14px', margin: '0 0 28px', lineHeight: '1.5' }}>
        Enter your email and we&apos;ll send reset instructions
      </p>

      <div style={{ position: 'relative', marginBottom: '24px' }}>
        <Mail size={17} color="#9ca3af" style={ICON_STYLE} />
        <input
          type="email" placeholder="Email address" value={forgotEmail}
          onChange={e => setForgotEmail(e.target.value)}
          required autoComplete="email"
          style={INPUT_STYLE} onFocus={focusInput} onBlur={blurInput}
        />
      </div>

      {error && (
        <p style={{ color: '#dc2626', fontSize: '13px', margin: '-8px 0 14px', textAlign: 'center' }}>{error}</p>
      )}

      <button type="submit" disabled={loading}
        style={{ ...PRIMARY_BTN, opacity: loading ? 0.75 : 1, cursor: loading ? 'not-allowed' : 'pointer', marginBottom: '20px' }}
        onMouseEnter={e => { if (!loading) hoverBtn(e, true); }}
        onMouseLeave={e => { if (!loading) hoverBtn(e, false); }}
      >
        {loading ? 'Sending…' : 'Send Reset Link'}
      </button>

      <div style={{ textAlign: 'center' }}>
        <button type="button" onClick={onBack}
          style={{ background: 'none', border: 'none', color: '#1A4734', fontSize: '13px', fontWeight: '600', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={14} /> Back to Sign In
        </button>
      </div>
    </form>
  );
};

export default ForgotForm;
