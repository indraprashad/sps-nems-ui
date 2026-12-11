import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from './AuthShell';
import NdiModal from '../../components/NdiModal';
import { Alert, Button, Field, Input } from '../../components/ui';
import { useStore } from '../../store/StoreContext';
import { completeReset, requestReset, sendResetOtp } from '../../actions/passwordReset';
import { spsPath } from '../../lib/spsPath';

export default function ForgotPassword() {
  const { run } = useStore();
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ empId: '', email: '', code: '', factor: 'NDI', factorValue: '', password: '', confirm: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [ndi, setNdi] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const tryRun = (fn, ...a) => {
    setError('');
    try { return run(fn, ...a); } catch (e) { setError(e.message); return null; }
  };

  if (step === 3) {
    return (
      <AuthShell title="Password updated">
        <Alert tone="green">Your password was changed and all your sessions were ended. A confirmation email was sent.</Alert>
        <Link to={spsPath('/login')} className="mt-4 block text-center text-sm text-emerald-700 hover:underline">Back to sign in</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset password" subtitle="Enter your Employee ID and registered email together.">
      {step === 1 && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const m = tryRun(requestReset, f.empId.trim(), f.email); if (m) { setMsg(m); setStep(2); } }}>
          <Field label="Employee ID" required><Input value={f.empId} onChange={set('empId')} /></Field>
          <Field label="Registered email" required><Input type="email" value={f.email} onChange={set('email')} /></Field>
          <Button type="submit" className="w-full" disabled={!f.empId || !f.email}>Send reset code</Button>
        </form>
      )}
      {step === 2 && (
        <form className="space-y-3" onSubmit={(e) => {
          e.preventDefault();
          if (tryRun(completeReset, { ...f, empId: f.empId.trim() }) !== null) setStep(3);
        }}>
          <Alert tone="blue">{msg}</Alert>
          <Field label="Reset code from email" required><Input value={f.code} onChange={set('code')} /></Field>
          <div>
            <div className="mb-1 text-xs font-medium text-slate-600">Second factor (MFA) *</div>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-1.5"><input type="radio" checked={f.factor === 'NDI'} onChange={() => setF({ ...f, factor: 'NDI', factorValue: '' })} /> Bhutan NDI proof</label>
              <label className="flex items-center gap-1.5"><input type="radio" checked={f.factor === 'SMS'} onChange={() => setF({ ...f, factor: 'SMS', factorValue: '' })} /> SMS OTP (ZESt mobile)</label>
            </div>
          </div>
          {f.factor === 'NDI' ? (
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setNdi(true)}>Prove with NDI</Button>
              <span className="text-xs text-slate-500">{f.factorValue ? `Proof received for ${f.factorValue}` : 'No proof yet'}</span>
            </div>
          ) : (
            <div className="flex gap-2">
              <Input placeholder="6-digit OTP" value={f.factorValue} onChange={set('factorValue')} />
              <Button variant="secondary" onClick={() => { const m = tryRun(sendResetOtp, f.empId.trim()); if (m) setMsg(m); }}>Send OTP</Button>
            </div>
          )}
          <Field label="New password" required hint="10+ chars with upper, lower, number and symbol"><Input type="password" value={f.password} onChange={set('password')} /></Field>
          <Field label="Confirm password" required><Input type="password" value={f.confirm} onChange={set('confirm')} /></Field>
          {error && <Alert tone="red">{error}</Alert>}
          <Button type="submit" className="w-full">Reset password</Button>
        </form>
      )}
      {step === 1 && error && <Alert tone="red" className="mt-3">{error}</Alert>}
      <Link to={spsPath('/login')} className="mt-4 block text-center text-sm text-emerald-700 hover:underline">Back to sign in</Link>
      <NdiModal open={ndi} purpose="confirm your identity" onClose={() => setNdi(false)} onProof={(id) => { setNdi(false); setF({ ...f, factorValue: id }); }} />
    </AuthShell>
  );
}
