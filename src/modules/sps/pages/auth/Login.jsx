import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Fingerprint, KeyRound, WifiOff } from 'lucide-react';
import AuthShell from './AuthShell';
import LoginPasswordForm from './LoginPasswordForm';
import LoginDemoAccounts from './LoginDemoAccounts';
import SecurityKeyModal from './SecurityKeyModal';
import NdiModal from '../../components/NdiModal';
import { Alert, Button } from '../../components/ui';
import { useStore } from '../../store/StoreContext';
import { ndiLogin, passwordLogin, securityKeyLogin, sessionPolicy } from '../../actions/auth';
import { throttleState } from '../../actions/loginThrottle';
import { DEMO_PASSWORD } from '../../data/seed';
import { spsPath } from '../../lib/spsPath';
import { getDeviceId, takeLoginNotice } from '../../components/session/device';

/** SPS-NEMS sign-in: Bhutan NDI (default), Employee ID + password, or a Manager security key while NDI is down. */
export default function Login() {
  const { db, me, run } = useStore();
  const nav = useNavigate();
  const { state } = useLocation();
  const deviceId = getDeviceId();
  const { ndiAvailable } = sessionPolicy(db);
  const [notice] = useState(takeLoginNotice);
  const [empId, setEmpId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // { kind: 'ndi' | 'key', empId }

  if (db.session && me) return <Navigate to={spsPath('/')} replace />;

  const attempt = (fn, ...args) => {
    setError('');
    try {
      run(fn, ...args);
      const from = state?.from;
      nav(from && from.startsWith(spsPath('/')) && !from.endsWith('/login') ? from : spsPath('/'), { replace: true });
    } catch (e) {
      setError(e.message);
    }
  };

  const openNdiOrKey = (pickedEmpId = '') => {
    setError('');
    setModal({ kind: ndiAvailable ? 'ndi' : 'key', empId: pickedEmpId });
  };

  const pickDemo = (u) => {
    if (u.roles.includes('MANAGER')) {
      openNdiOrKey(u.empId);
      return;
    }
    setEmpId(u.empId);
    setPassword(DEMO_PASSWORD);
    setError('');
  };

  return (
    <AuthShell title="Sign in" subtitle="Bhutan NDI is the default sign-in method for all roles." privacy>
      {notice && <div className="mb-3" role="status"><Alert tone="blue">{notice}</Alert></div>}

      {ndiAvailable ? (
        <Button className="w-full" icon={Fingerprint} onClick={() => openNdiOrKey()}>Login with Bhutan NDI</Button>
      ) : (
        <div className="space-y-2">
          <div role="status">
            <Alert tone="amber">
              <span className="flex items-start gap-2">
                <WifiOff size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                Bhutan NDI is currently unavailable. Managers can sign in with their security key; other users can use Employee ID and password.
              </span>
            </Alert>
          </div>
          <Button className="w-full" icon={KeyRound} onClick={() => openNdiOrKey()}>Manager: sign in with security key</Button>
        </div>
      )}

      <div className="my-4 flex items-center gap-3 text-xs text-slate-500">
        <span className="h-px flex-1 bg-slate-200" />or Employee ID &amp; password<span className="h-px flex-1 bg-slate-200" />
      </div>

      <LoginPasswordForm
        empId={empId} setEmpId={setEmpId} password={password} setPassword={setPassword}
        throttle={throttleState(db, empId, deviceId)} error={error}
        onSubmit={(challengeAnswer) => attempt(passwordLogin, empId.trim(), password, { deviceId, challengeAnswer })}
      />

      <LoginDemoAccounts users={db.users} onPick={pickDemo} />

      {modal?.kind === 'ndi' && (
        <NdiModal open fixedEmpId={modal.empId} onClose={() => setModal(null)}
          onProof={(id) => { setModal(null); attempt(ndiLogin, id, { deviceId }); }} />
      )}
      {modal?.kind === 'key' && (
        <SecurityKeyModal open initialEmpId={modal.empId} onClose={() => setModal(null)}
          onAssert={(id, keyId) => { setModal(null); attempt(securityKeyLogin, id, keyId, { deviceId }); }} />
      )}
    </AuthShell>
  );
}
