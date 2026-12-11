import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { Button } from '../../components/ui';
import { spsPath } from '../../lib/spsPath';

const inputCls = 'w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100';

/** Seconds until `iso`, re-rendering every second while positive. */
function useCountdown(iso) {
  const [now, setNow] = useState(() => Date.now());
  const left = iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 1000)) : 0;
  useEffect(() => {
    if (!left) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [left]);
  return left;
}

/** Employee ID + password, with progressive delay and a check after repeated failures. */
export default function LoginPasswordForm({ empId, setEmpId, password, setPassword, throttle, error, onSubmit }) {
  const [answer, setAnswer] = useState('');
  const wait = useCountdown(throttle.nextAllowedAt);
  const locked = !!throttle.lockedUntil;
  const invalid = !!error;

  const submit = (e) => {
    e.preventDefault();
    onSubmit(answer);
    setAnswer('');
  };

  return (
    <form className="space-y-3" onSubmit={submit} noValidate aria-describedby={error ? 'sps-login-error' : undefined}>
      <div>
        <label htmlFor="sps-emp-id" className="mb-1 block text-sm font-medium text-slate-700">
          Employee ID <span className="text-red-600" aria-hidden="true">*</span>
        </label>
        <input id="sps-emp-id" inputMode="numeric" autoComplete="username" required aria-required="true" aria-invalid={invalid}
          className={inputCls + (invalid ? ' border-red-400' : ' border-slate-300')}
          value={empId} onChange={(e) => setEmpId(e.target.value.replace(/\D/g, ''))} />
      </div>
      <div>
        <label htmlFor="sps-password" className="mb-1 block text-sm font-medium text-slate-700">
          Password <span className="text-red-600" aria-hidden="true">*</span>
        </label>
        <input id="sps-password" type="password" autoComplete="current-password" required aria-required="true" aria-invalid={invalid}
          className={inputCls + (invalid ? ' border-red-400' : ' border-slate-300')}
          value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>

      {throttle.challenge && !locked && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
          <label htmlFor="sps-challenge" className="mb-1 block text-sm font-medium text-amber-900">
            Security check: what is {throttle.challenge.a} + {throttle.challenge.b}?
          </label>
          <input id="sps-challenge" inputMode="numeric" required aria-required="true"
            className={inputCls + ' border-amber-300 bg-white'} value={answer}
            onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ''))} />
          <p className="mt-1 text-xs text-amber-800">Shown after several failed attempts from this device.</p>
        </div>
      )}

      {error && (
        <div id="sps-login-error" role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</div>
      )}
      {wait > 0 && !locked && (
        <p className="text-sm text-slate-600" aria-live="polite">You can try again in <b className="tabular-nums">{wait}s</b>.</p>
      )}

      <Button type="submit" variant="secondary" className="w-full" icon={LogIn}
        disabled={!empId || !password || wait > 0 || locked || (throttle.challenge && !answer)}>
        Login
      </Button>
      <div className="text-right"><Link to={spsPath('/forgot')} className="text-sm text-emerald-700 hover:underline">Forgotten password?</Link></div>
    </form>
  );
}
