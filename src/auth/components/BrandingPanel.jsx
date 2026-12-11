import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import BfdaLogo from '../../assets/Bfda-Logo.png';

const getHeading = (isReset, isForgot) => {
  if (isReset) return 'Secure Reset';
  if (isForgot) return 'Remember it?';
  return 'Need help?';
};

const getSubtext = (isReset, isForgot) => {
  if (isReset) return 'Choose a strong, unique password to keep your National animal biosecurity assessment system account safe.';
  if (isForgot) return 'Remembered your password? Head back and sign in to your portal.';
  return 'Forgot your password? No worries — reset it in a few seconds.';
};

const BrandingPanel = ({ isMobile = false, isForgot, isReset, onToggleMode }) => (
  <div style={{
    width: '100%',
    height: isMobile ? '160px' : '100%',
    background: 'linear-gradient(135deg, #0f2d1f 0%, #1A4734 55%, #235c42 100%)',
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    padding: isMobile ? '24px' : '48px 36px',
    boxSizing: 'border-box', textAlign: 'center',
    position: 'relative', overflow: 'hidden', flexShrink: 0,
  }}>
    <div style={{ position: 'absolute', inset: 0, opacity: 0.05, backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '24px 24px', pointerEvents: 'none' }} />
    <div style={{ position: 'absolute', top: '-50px', right: '-50px', width: '180px', height: '180px', borderRadius: '50%', background: 'rgba(102,187,106,0.1)', pointerEvents: 'none' }} />
    <div style={{ position: 'absolute', bottom: '-30px', left: '-30px', width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(102,187,106,0.08)', pointerEvents: 'none' }} />

    {!isMobile && (
      <Link to="/" style={{ width: '64px', height: '64px', borderRadius: '16px', backgroundColor: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px', position: 'relative', zIndex: 1 }}>
        <img src={BfdaLogo} alt="National animal biosecurity assessment system" style={{ width: '40px', height: '40px' }} />
      </Link>
    )}

    {isMobile ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', position: 'relative', zIndex: 1 }}>
        <Link to="/" style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <img src={BfdaLogo} alt="National animal biosecurity assessment system" style={{ width: '28px', height: '28px' }} />
        </Link>
        <div style={{ textAlign: 'left' }}>
          <div style={{ color: '#fff', fontSize: '20px', fontWeight: '800', lineHeight: 1.2, letterSpacing: '-0.01em' }}>National animal biosecurity assessment system portal</div>
          <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: '12px', marginTop: '2px' }}>National animal biosecurity assessment system</div>
        </div>
      </div>
    ) : (
      <>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h3 style={{ color: '#fff', fontSize: '22px', fontWeight: '800', margin: '0 0 10px', letterSpacing: '-0.01em' }}>
            {getHeading(isReset, isForgot)}
          </h3>
          <p style={{ color: 'rgba(255,255,255,0.68)', fontSize: '13px', lineHeight: '1.7', margin: '0 0 28px', maxWidth: '210px' }}>
            {getSubtext(isReset, isForgot)}
          </p>
          {isReset
            ? ['At least 8 characters', 'Mix of uppercase & numbers', 'Avoid common passwords'].map(tip => (
              <div key={tip} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <ShieldCheck size={13} color="#81C784" style={{ flexShrink: 0 }} />
                <span style={{ color: 'rgba(255,255,255,0.65)', fontSize: '12px', textAlign: 'left' }}>{tip}</span>
              </div>
            ))
            : (
              <button onClick={onToggleMode}
                style={{ backgroundColor: 'transparent', color: '#fff', border: '2px solid rgba(255,255,255,0.65)', borderRadius: '10px', padding: '10px 26px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s', letterSpacing: '0.02em' }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.12)'; e.currentTarget.style.borderColor = '#fff'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.65)'; }}
              >
                {isForgot ? 'Sign In' : 'Reset Password'}
              </button>
            )
          }
        </div>
        <div style={{ position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)', display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(102,187,106,0.15)', border: '1px solid rgba(102,187,106,0.3)', borderRadius: '100px', padding: '5px 12px', whiteSpace: 'nowrap', marginTop: isReset ? '14px' : 0 }}>
          <ShieldCheck size={12} color="#81C784" />
          <span style={{ fontSize: '11px', fontWeight: '600', color: '#81C784', letterSpacing: '0.06em' }}>NABAS · OFFICIAL PORTAL</span>
        </div>
      </>
    )}
  </div>
);

export default BrandingPanel;
