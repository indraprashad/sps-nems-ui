import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { VDP_PATH } from '../view/vdp/vdpContent.js';
import { resetPasswordServices } from '../services/userServices';
import BrandingPanel from './components/BrandingPanel';
import { NoTokenView, SuccessView } from './components/ResetPasswordStatusViews';
import ResetPasswordFormView from './components/ResetPasswordFormView';
import { useIsMobile } from '../utils/use-mobile';

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isMobile = useIsMobile();
  const token = searchParams.get('token');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState(token ? 'form' : 'no-token');
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (status !== 'success') return;
    if (countdown === 0) { navigate('/login'); return; }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [status, countdown, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (newPassword !== confirmPassword) { setError('Passwords do not match.'); return; }
    setError('');
    setLoading(true);
    try {
      await resetPasswordServices('post', { token, new_password: newPassword });
      setStatus('success');
    } catch (err) {
      setError(typeof err === 'string' ? err : err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  let activeView;
  if (status === 'no-token') {
    activeView = <NoTokenView onBack={() => navigate('/login')} />;
  } else if (status === 'success') {
    activeView = <SuccessView countdown={countdown} onNavigate={() => navigate('/login')} />;
  } else {
    activeView = (
      <ResetPasswordFormView
        isMobile={isMobile}
        newPassword={newPassword} setNewPassword={v => { setNewPassword(v); setError(''); }}
        confirmPassword={confirmPassword} setConfirmPassword={v => { setConfirmPassword(v); setError(''); }}
        showNew={showNew} setShowNew={setShowNew}
        showConfirm={showConfirm} setShowConfirm={setShowConfirm}
        loading={loading} error={error}
        onSubmit={handleSubmit}
        onBack={() => navigate('/login')}
      />
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #e4ede7 0%, #c5d9ca 100%)', padding: isMobile ? '16px' : '24px', fontFamily: "'Inter', system-ui, sans-serif" }}>
      {isMobile ? (
        <div style={{ width: '100%', maxWidth: '420px', borderRadius: '24px', overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.14), 0 4px 16px rgba(0,0,0,0.06)', background: '#fff' }}>
          <BrandingPanel isMobile isReset />
          <div style={{ padding: '32px 28px 36px' }}>{activeView}</div>
        </div>
      ) : (
        <div style={{ width: '100%', maxWidth: '860px', height: '520px', display: 'flex', borderRadius: '30px', overflow: 'hidden', boxShadow: '0 24px 72px rgba(0,0,0,0.14), 0 4px 20px rgba(0,0,0,0.07)', background: '#fff' }}>
          <div style={{ width: '50%', flexShrink: 0 }}>
            <BrandingPanel isReset />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 44px', boxSizing: 'border-box', overflowY: 'auto' }}>
            {activeView}
          </div>
        </div>
      )}
      <p style={{ color: 'rgba(26,71,52,0.5)', fontSize: '12px', marginTop: '20px', textAlign: 'center' }}>
        © {new Date().getFullYear()} Bhutan Food and Drug Authority · Government of Bhutan
        {' · '}
        <Link to={VDP_PATH} style={{ color: '#1A6B58', fontWeight: 600 }}>Vulnerability Disclosure Policy</Link>
      </p>
    </div>
  );
};

export default ResetPassword;
