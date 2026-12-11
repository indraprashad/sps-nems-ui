import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Fingerprint } from 'lucide-react';
import AuthShell from './AuthShell';
import NdiModal from '../../components/NdiModal';
import { Alert, Button, Field, Input } from '../../components/ui';
import { useStore } from '../../store/StoreContext';
import { activateAccount } from '../../actions/users';
import { spsPath } from '../../lib/spsPath';

/** Activation: valid link → NDI sign-in matched against ZESt record → set password (FRD 5.2.2.2 BL15). */
export default function Activate() {
  const { token } = useParams();
  const { db, run } = useStore();
  const t = db.activationTokens.find((x) => x.token === token);
  const user = t && db.users.find((u) => u.id === t.userId);
  const [ndiEmpId, setNdiEmpId] = useState('');
  const [ndi, setNdi] = useState(false);
  const [pw, setPw] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const isManager = user?.roles.includes('MANAGER');

  const linkProblem = !t || t.revoked ? 'This activation link is invalid or has been replaced by a newer link.'
    : t.used ? 'This activation link has already been used.'
      : new Date(t.expiresAt) < new Date() ? 'This activation link has expired. Ask the NEP Manager to resend it.' : null;

  if (done) {
    return (
      <AuthShell title="Account activated">
        <Alert tone="green">Your account is active and your NDI identity is linked. The NEP Manager has been notified.</Alert>
        <Link to={spsPath('/login')} className="mt-4 block text-center text-sm text-emerald-700 hover:underline">Go to sign in</Link>
      </AuthShell>
    );
  }
  if (linkProblem) {
    return (
      <AuthShell title="Activation link problem">
        <Alert tone="red">{linkProblem}</Alert>
        <Link to={spsPath('/login')} className="mt-4 block text-center text-sm text-emerald-700 hover:underline">Back to sign in</Link>
      </AuthShell>
    );
  }

  const submit = (e) => {
    e.preventDefault();
    setError('');
    try {
      run(activateAccount, token, ndiEmpId, pw.password, pw.confirm);
      setDone(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthShell title={`Activate account — ${user.name}`} subtitle="Step 1: sign in with Bhutan NDI. Step 2: set your password." privacy>
      <form className="space-y-3" onSubmit={submit}>
        <div className="flex items-center gap-3">
          <Button variant={ndiEmpId ? 'secondary' : 'primary'} icon={Fingerprint} onClick={() => setNdi(true)}>Sign in with Bhutan NDI</Button>
          <span className="text-xs text-slate-500">{ndiEmpId ? `Proof received: ${ndiEmpId}` : 'Required before setting a password'}</span>
        </div>
        {isManager ? (
          <Alert tone="blue">Manager accounts always sign in with Bhutan NDI, so no password is set.</Alert>
        ) : (
          <>
            <Field label="New password" required hint="10+ chars with upper, lower, number and symbol">
              <Input type="password" disabled={!ndiEmpId} value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} />
            </Field>
            <Field label="Confirm password" required>
              <Input type="password" disabled={!ndiEmpId} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
            </Field>
          </>
        )}
        {error && <Alert tone="red">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={!ndiEmpId}>Activate account</Button>
      </form>
      <NdiModal open={ndi} purpose="activate your account" onClose={() => setNdi(false)} onProof={(id) => { setNdiEmpId(id); setNdi(false); }} />
    </AuthShell>
  );
}
