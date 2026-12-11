import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Alert, Button, Field, Select, Modal } from '../../components/ui';
import { useStore } from '../../store/StoreContext';
import { securityKeysOf } from '../../actions/auth';

/**
 * Simulated FIDO2 / WebAuthn security-key sign-in: the phishing-resistant
 * fallback for Manager accounts while Bhutan NDI is unavailable (FRD 5.2.3.2 BL13).
 */
export default function SecurityKeyModal({ open, onClose, onAssert, initialEmpId = '' }) {
  const { db } = useStore();
  const managers = db.users.filter((u) => u.roles.includes('MANAGER') && u.status === 'ACTIVE');
  const [empId, setEmpId] = useState(initialEmpId);
  const user = managers.find((u) => u.empId === empId);
  const keys = securityKeysOf(user);
  const [keyId, setKeyId] = useState('');
  const chosenKey = keys.find((k) => k.id === keyId) ? keyId : keys[0]?.id || '';

  return (
    <Modal open={open} onClose={onClose} title="Sign in with a security key"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button icon={KeyRound} disabled={!empId || !chosenKey} onClick={() => onAssert(empId, chosenKey)}>Touch key</Button>
      </>}>
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-emerald-50 ring-4 ring-emerald-100">
          <KeyRound size={36} className="text-emerald-700" aria-hidden="true" />
        </div>
        <p className="text-sm text-slate-600">
          Insert your BFDA-issued security key and touch it when it blinks. Only Manager accounts can use this while Bhutan NDI is down.
        </p>
      </div>
      <Alert tone="amber">Prototype: choose the Manager and the key that is &ldquo;touched&rdquo;.</Alert>
      <Field label="Manager account">
        <Select value={empId} onChange={(e) => { setEmpId(e.target.value); setKeyId(''); }} placeholder="Select account…"
          options={managers.map((u) => ({ value: u.empId, label: `${u.name} — ${u.empId}` }))} />
      </Field>
      {user && (
        <Field label="Registered security key">
          <Select value={chosenKey} onChange={(e) => setKeyId(e.target.value)} options={keys.map((k) => ({ value: k.id, label: k.label }))} />
        </Field>
      )}
    </Modal>
  );
}
