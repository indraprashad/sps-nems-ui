import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { INPUT_STYLE, PRIMARY_BTN, ICON_STYLE, focusInput, blurInput, hoverBtn } from '../authStyles.js';

const SignInForm = ({ email, setEmail, password, setPassword, showPw, setShowPw, loading, error, onSubmit, onForgot, isMobile }) => (
  <form onSubmit={onSubmit} style={{ width: '100%' }}>
    <h2 style={{ fontSize: isMobile ? '24px' : '28px', fontWeight: '800', color: '#111827', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
      Welcome back
    </h2>
    <p style={{ color: '#6b7280', fontSize: '14px', margin: '0 0 28px', lineHeight: '1.5' }}>
      Sign in to your National Animal Biosecurity Assessment System Portal account
    </p>

    <div style={{ position: 'relative', marginBottom: '14px' }}>
      <Mail size={17} color="#9ca3af" style={ICON_STYLE} />
      <input
        type="text" placeholder="Username" value={email}
        onChange={e => setEmail(e.target.value)}
        required autoComplete="username"
        style={INPUT_STYLE} onFocus={focusInput} onBlur={blurInput}
      />
    </div>

    <div style={{ position: 'relative', marginBottom: '10px' }}>
      <Lock size={17} color="#9ca3af" style={ICON_STYLE} />
      <input
        type={showPw ? 'text' : 'password'} placeholder="Password" value={password}
        onChange={e => setPassword(e.target.value)}
        required autoComplete="current-password"
        style={{ ...INPUT_STYLE, paddingRight: '44px' }} onFocus={focusInput} onBlur={blurInput}
      />
      <button
        type="button" onClick={() => setShowPw(p => !p)}
        aria-label={showPw ? 'Hide password' : 'Show password'}
        style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}
      >
        {showPw ? <EyeOff size={17} color="#9ca3af" /> : <Eye size={17} color="#9ca3af" />}
      </button>
    </div>

    <div style={{ textAlign: 'right', marginBottom: '24px' }}>
      <button type="button" onClick={onForgot}
        style={{ background: 'none', border: 'none', color: '#1A4734', fontSize: '13px', fontWeight: '600', cursor: 'pointer', padding: 0 }}
      >
        Forgot password?
      </button>
    </div>

    {error && (
      <p style={{ color: '#dc2626', fontSize: '13px', margin: '0 0 14px', textAlign: 'center' }}>{error}</p>
    )}

    <button type="submit" disabled={loading}
      style={{ ...PRIMARY_BTN, opacity: loading ? 0.75 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
      onMouseEnter={e => { if (!loading) hoverBtn(e, true); }}
      onMouseLeave={e => { if (!loading) hoverBtn(e, false); }}
    >
      {loading ? 'Signing in…' : 'Sign In'}
    </button>
    <div style={{ marginTop: '18px', padding: '12px 14px', background: '#E7EFE9', borderRadius: '10px', fontSize: '12px', color: '#10463A', lineHeight: 1.6 }}>
      <strong>Static demo</strong>: no server, so any password works. You are signed in as Mr. Indra Adhikari (Admin).
      To see other roles, use <code>karma.dorji</code> (Supervisor), <code>pema.wangmo</code> (Focal Officer),{' '}
      <code>sonam.tshering</code> (Inspector) or <code>deki.choden</code> (Read Only).
    </div>
  </form>
);

export default SignInForm;
