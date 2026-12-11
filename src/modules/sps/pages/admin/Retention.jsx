import { useState } from 'react';
import { Save } from 'lucide-react';
import { useAction, useStore } from '../../store/StoreContext';
import { updateRetention } from '../../actions/settings';
import { Alert, Button, Card, Input, PageHeader } from '../../components/ui';

/** Records retention & disposal schedule by record class (NFR 1.2.1f). Nothing is deleted automatically. */
export default function Retention() {
  const { db } = useStore();
  const act = useAction();
  const [rows, setRows] = useState(db.retention.map((r) => ({ ...r })));
  const [errors, setErrors] = useState({});
  const set = (i, k, v) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const save = () => {
    const res = act(updateRetention, [rows], 'Retention schedule saved and logged');
    setErrors(res.ok ? {} : res.error.fields || {});
  };
  return (
    <div className="max-w-5xl">
      <PageHeader title="Retention & Disposal" subtitle="How long each kind of record stays active, then archived, before disposal is considered."
        actions={<Button icon={Save} onClick={save}>Save schedule</Button>} />
      <Alert tone="amber" className="mb-4">
        SPS-NEMS never deletes records automatically. When a record passes its archive period it is listed for the NEP Manager,
        who approves disposal. A legal hold stops disposal for that class entirely. The final schedule must be approved by BFDA.
      </Alert>
      <Card bodyClass="overflow-x-auto">
        <table className="min-w-full text-sm">
          <caption className="sr-only">Retention schedule</caption>
          <thead className="bg-slate-50 text-xs text-slate-700 uppercase">
            <tr>
              <th scope="col" className="px-3 py-2 text-left">Record class</th>
              <th scope="col" className="px-3 py-2 text-left">Active (years)</th>
              <th scope="col" className="px-3 py-2 text-left">Then archived (years)</th>
              <th scope="col" className="px-3 py-2 text-left">Legal hold</th>
              <th scope="col" className="px-3 py-2 text-left">Disposal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r, i) => (
              <tr key={r.recordClass}>
                <th scope="row" className="px-3 py-2 text-left font-medium text-slate-900">{r.recordClass}</th>
                <td className="px-3 py-2">
                  <Input type="number" min={1} max={50} className="max-w-24" aria-label={`${r.recordClass} active years`} aria-invalid={!!errors[`a${i}`]} value={r.activeYears} onChange={(e) => set(i, 'activeYears', e.target.value)} />
                  {errors[`a${i}`] && <span className="block text-xs text-red-700">{errors[`a${i}`]}</span>}
                </td>
                <td className="px-3 py-2">
                  <Input type="number" min={0} max={100} className="max-w-24" aria-label={`${r.recordClass} archive years`} aria-invalid={!!errors[`r${i}`]} value={r.archiveYears} onChange={(e) => set(i, 'archiveYears', e.target.value)} />
                  {errors[`r${i}`] && <span className="block text-xs text-red-700">{errors[`r${i}`]}</span>}
                </td>
                <td className="px-3 py-2">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={r.legalHold} onChange={(e) => set(i, 'legalHold', e.target.checked)} />
                    <span className="text-xs">{r.legalHold ? 'On hold' : 'No hold'}</span></label>
                </td>
                <td className="px-3 py-2 text-xs text-slate-700">{r.disposal}<div className="text-slate-600">Total kept: {Number(r.activeYears) + Number(r.archiveYears)} years</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
