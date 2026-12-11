import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { VDP_PATH } from '../view/vdp/vdpContent.js';
import { DispatchContext } from '../store/index.js';
import { authServices } from '../services/authServices.jsx';
import { forgotPasswordServices } from '../services/userServices.jsx';
import { useIsMobile } from '../utils/use-mobile.js';
import { DEFAULT_USERNAME, DEMO_PASSWORD } from '../mock/seed/users.js';
import BrandingPanel from './components/BrandingPanel.jsx';
import SignInForm from './components/SignInForm.jsx';
import ForgotForm from './components/ForgotForm.jsx';

const SignIn = () => {
  const dispatch = useContext(DispatchContext);
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const [mode, setMode] = useState('signin');
  const [showPw, setShowPw] = useState(false);
  const [email, setEmail] = useState(DEFAULT_USERNAME); // static demo: Mr. Indra Adhikari
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [forgotEmail, setForgotEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [error, setError] = useState('');
  const [forgotError, setForgotError] = useState('');

  const isForgot = mode === 'forgot';

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await authServices('post', '/auth/login', { username: email, password }, dispatch);
      navigate('/dashboard');
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setForgotError('');
    try {
      await forgotPasswordServices('post', { email: forgotEmail });
      setResetSent(true);
    } catch (err) {
      setForgotError(typeof err === 'string' ? err : 'Failed to send reset link. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formProps = {
    email, setEmail, password, setPassword, showPw, setShowPw,
    loading, error, isMobile,
    onSubmit: handleLogin,
    onForgot: () => setMode('forgot'),
  };

  const forgotProps = {
    forgotEmail, setForgotEmail, loading, resetSent, error: forgotError, isMobile,
    onSubmit: handleReset,
    onBack: () => { setResetSent(false); setForgotError(''); setMode('signin'); },
  };

  const brandingProps = {
    isForgot,
    onToggleMode: () => setMode(isForgot ? 'signin' : 'forgot'),
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #e4ede7 0%, #c5d9ca 100%)',
      padding: isMobile ? '16px' : '24px',
      fontFamily: "'Inter', system-ui, sans-serif",
    }}>
      {isMobile ? (
        <div style={{ width: '100%', maxWidth: '420px', borderRadius: '24px', overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.14), 0 4px 16px rgba(0,0,0,0.06)', background: '#fff' }}>
          <BrandingPanel isMobile {...brandingProps} />
          <div style={{ padding: '32px 28px 36px' }}>
            {isForgot ? <ForgotForm {...forgotProps} /> : <SignInForm {...formProps} />}
          </div>
        </div>
      ) : (
        <div style={{ width: '100%', maxWidth: '860px', height: '520px', position: 'relative', borderRadius: '30px', overflow: 'hidden', boxShadow: '0 24px 72px rgba(0,0,0,0.14), 0 4px 20px rgba(0,0,0,0.07)', background: '#fff' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '50%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 44px', boxSizing: 'border-box', zIndex: 1 }}>
            <SignInForm {...formProps} />
          </div>
          <div style={{ position: 'absolute', top: 0, right: 0, width: '50%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 44px', boxSizing: 'border-box', zIndex: 1 }}>
            <ForgotForm {...forgotProps} />
          </div>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '50%', height: '100%', zIndex: 10, transform: isForgot ? 'translateX(0)' : 'translateX(100%)', transition: 'transform 0.75s cubic-bezier(0.77, 0, 0.18, 1)' }}>
            <BrandingPanel {...brandingProps} />
          </div>
        </div>
      )}

      <p style={{ color: 'rgba(26,71,52,0.5)', fontSize: '12px', marginTop: '20px', textAlign: 'center' }}>
        © {new Date().getFullYear()} National Animal Biosecurity Assessment System · Royal Government of Bhutan
        {' · '}
        <Link to={VDP_PATH} style={{ color: '#1A6B58', fontWeight: 600 }}>Vulnerability Disclosure Policy</Link>
      </p>
    </div>
  );
};

export default SignIn;
