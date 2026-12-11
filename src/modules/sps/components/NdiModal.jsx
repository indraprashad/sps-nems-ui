import { useState } from 'react';
import { QrCode, Smartphone } from 'lucide-react';
import { Alert, Button, Field, Modal, Select } from './ui';
import { ZEST } from '../data/zest';

/**
 * Simulated Bhutan NDI proof request. In production the user scans a QR with the NDI wallet
 * and the system receives a verified Employee ID / identity; here the tester picks the wallet holder.
 */
export default function NdiModal({ open, onClose, onProof, purpose = 'sign in', fixedEmpId }) {
  const [empId, setEmpId] = useState(fixedEmpId || '');
  const opts = ZEST.map((z) => ({ value: z.empId, label: `${z.name} — ${z.empId}` }));
  return (
    <Modal open={open} onClose={onClose} title="Login with Bhutan NDI"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button icon={Smartphone} disabled={!empId} onClick={() => onProof(empId)}>Approve in wallet</Button>
      </>}>
      <div className="flex items-center gap-4">
        <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50">
          <QrCode size={72} className="text-slate-700" />
        </div>
        <p className="text-sm text-slate-600">
          Scan this QR code with the Bhutan NDI wallet to {purpose}. The wallet shares a verified proof of your Employee ID.
        </p>
      </div>
      <Alert tone="amber">Prototype: choose whose wallet is approving the proof request.</Alert>
      <Field label="Wallet holder (simulated)">
        <Select options={opts} value={empId} onChange={(e) => setEmpId(e.target.value)} placeholder="Select wallet holder…" />
      </Field>
    </Modal>
  );
}
