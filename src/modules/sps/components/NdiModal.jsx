import { useEffect, useState } from 'react';
import { RefreshCw, Smartphone, Timer } from 'lucide-react';
import { Alert, Button, Field, Modal, Select } from './ui';
import { ZEST } from '../data/zest';
import NdiScanPanel from './ndi/NdiScanPanel';

const QR_LIFETIME_S = 120; // a proof request expires; the user can refresh it

/**
 * Simulated Bhutan NDI proof request. In production the user scans the QR with
 * the NDI wallet and the system receives a verified identity; here the tester
 * picks whose wallet "scanned" it and approves.
 */
export default function NdiModal({ open, onClose, onProof, purpose = 'sign in', fixedEmpId }) {
  const [empId, setEmpId] = useState(fixedEmpId || '');
  const [round, setRound] = useState(0);
  const [left, setLeft] = useState(QR_LIFETIME_S);

  useEffect(() => {
    if (!open) return undefined;
    setLeft(QR_LIFETIME_S);
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [open, round]);

  const expired = left === 0;
  const opts = ZEST.map((z) => ({ value: z.empId, label: `${z.name} — ${z.empId}` }));
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  return (
    <Modal open={open} onClose={onClose} title={`Bhutan NDI — ${purpose}`}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button icon={Smartphone} disabled={!empId || expired} onClick={() => onProof(empId)}>Approve in wallet</Button>
      </>}>
      <NdiScanPanel seed={`ndi-${purpose}-${round}`} />

      <div className="flex items-center justify-center gap-3 text-sm" aria-live="polite">
        {expired ? (
          <span className="font-medium text-red-700">This code has expired.</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-slate-600">
            <Timer size={15} aria-hidden="true" /> Code expires in {mmss}
          </span>
        )}
        <button type="button" onClick={() => setRound((r) => r + 1)}
          className="inline-flex min-h-8 items-center gap-1 rounded px-2 font-medium text-emerald-800 hover:bg-emerald-50 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none">
          <RefreshCw size={14} aria-hidden="true" /> New code
        </button>
      </div>

      <div className="border-t border-dashed border-slate-200 pt-4">
        <Alert tone="amber">Demo: no phone needed. Choose whose wallet scans the code, then approve.</Alert>
        <Field label="Wallet holder (simulated)">
          <Select options={opts} value={empId} onChange={(e) => setEmpId(e.target.value)}
            placeholder="Select wallet holder…" disabled={!!fixedEmpId} />
        </Field>
      </div>
    </Modal>
  );
}
