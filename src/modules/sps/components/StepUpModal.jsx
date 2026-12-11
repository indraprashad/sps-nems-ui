import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Alert, Button, Field, Input, Modal } from './ui';
import { useStore } from '../store/StoreContext';
import { securityKeysOf, sessionPolicy, stepUp } from '../actions/auth';

/**
 * Step-up re-authentication (FRD 5.2.3.2 BL14). Managers re-prove with NDI, or
 * with their security key while NDI is unavailable; others may use NDI or
 * their password. NDI is simulated by confirming the wallet's Employee ID.
 */
export default function StepUpModal({ open, reason, onCancel, onVerified }) {
  const { db, me, run } = useStore();
  const ndiUp = sessionPolicy(db).ndiAvailable;
  const isManager = me?.roles.includes('MANAGER');
  const methods = isManager ? [ndiUp ? 'NDI' : 'KEY'] : [ndiUp ? 'NDI' : null, 'PASSWORD'].filter(Boolean);
  const [picked, setPicked] = useState(null);
  const method = methods.includes(picked) ? picked : methods[0];
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const keys = securityKeysOf(me);

  const submit = () => {
    const proof = method === 'NDI' ? me.empId : method === 'KEY' ? keys[0]?.id : value;
    try {
      run(stepUp, method, proof);
      setValue('');
      setError('');
      onVerified();
    } catch (e) {
      setError(e.message);
    }
  };

  const label = { NDI: 'Bhutan NDI', PASSWORD: 'Password', KEY: 'Security key' };

  return (
    <Modal open={open} onClose={onCancel} title="Confirm it's you"
      footer={<><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button icon={ShieldCheck} onClick={submit}>Verify</Button></>}>
      <p className="text-sm text-slate-600">Re-authentication is required to <b>{reason}</b>.</p>
      {methods.length > 1 && (
        <fieldset className="flex gap-4 text-sm">
          <legend className="sr-only">Verification method</legend>
          {methods.map((m) => (
            <label key={m} className="flex items-center gap-1.5">
              <input type="radio" name="stepup-method" checked={method === m} onChange={() => setPicked(m)} />
              {label[m]}
            </label>
          ))}
        </fieldset>
      )}
      {!ndiUp && <Alert tone="amber">Bhutan NDI is currently unavailable.</Alert>}
      {method === 'NDI' && (
        <Alert tone="blue">
          Simulated Bhutan NDI: approve the proof request in your wallet for Employee ID <b>{me?.empId}</b>, then press Verify.
        </Alert>
      )}
      {method === 'KEY' && (
        <Alert tone="blue">Simulated security key: touch <b>{keys[0]?.label}</b>, then press Verify.</Alert>
      )}
      {method === 'PASSWORD' && (
        <Field label="Password" hint="Demo password: Password@123">
          <Input type="password" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
        </Field>
      )}
      {error && <div role="alert"><Alert tone="red">{error}</Alert></div>}
    </Modal>
  );
}
