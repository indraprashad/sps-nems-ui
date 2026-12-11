import { Check, Minus } from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { PERMS, PERM_LABELS, ROLE_LABEL, INCOMPATIBLE, HANDLING, LEVELS } from '../../lib/permissions';
import { Alert, Card, PageHeader } from '../../components/ui';

const ROLES = Object.keys(PERMS);
const PERSONAS = [
  ['Manager', { roles: ['MANAGER'], tradeCleared: true }],
  ['Focal (trade-cleared)', { roles: ['FOCAL'], tradeCleared: true }],
  ['Focal', { roles: ['FOCAL'], tradeCleared: false }],
  ['Read-only', { roles: ['READONLY'], tradeCleared: false }],
];

const Tick = ({ ok, label }) => (ok
  ? <Check size={16} className="mx-auto text-emerald-700" aria-label={`${label}: yes`} />
  : <Minus size={16} className="mx-auto text-slate-400" aria-label={`${label}: no`} />);

/** Read-only access control matrix (NFR 1.2.3e) and classification handling rules (NFR 1.2.1e). */
export default function AccessMatrix() {
  const { db } = useStore();
  const holders = (r) => db.users.filter((u) => u.roles.includes(r) && u.status === 'ACTIVE').length;
  return (
    <div className="max-w-5xl">
      <PageHeader title="Access Control Matrix" subtitle="What each role can do. Generated from the rules the system enforces, so it is always current." />
      <Card title="Roles and permissions" className="mb-4" bodyClass="overflow-x-auto">
        <table className="min-w-full text-sm">
          <caption className="sr-only">Permissions by role</caption>
          <thead className="bg-slate-50 text-xs text-slate-700 uppercase">
            <tr><th scope="col" className="px-3 py-2 text-left">Permission</th>
              {ROLES.map((r) => <th key={r} scope="col" className="px-3 py-2 text-center">{ROLE_LABEL[r]}<div className="font-normal normal-case text-slate-600">{holders(r)} active</div></th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {Object.entries(PERM_LABELS).map(([p, label]) => (
              <tr key={p}><th scope="row" className="px-3 py-2 text-left font-normal text-slate-800">{label}</th>
                {ROLES.map((r) => <td key={r} className="px-3 py-2"><Tick ok={PERMS[r].includes(p)} label={`${ROLE_LABEL[r]} – ${label}`} /></td>)}</tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card title="Information classification handling" className="mb-4" bodyClass="overflow-x-auto">
        <table className="min-w-full text-sm">
          <caption className="sr-only">Who may view, export and print each classification</caption>
          <thead className="bg-slate-50 text-xs text-slate-700 uppercase">
            <tr><th scope="col" className="px-3 py-2 text-left">Classification</th><th scope="col" className="px-3 py-2 text-left">Action</th>
              {PERSONAS.map(([n]) => <th key={n} scope="col" className="px-3 py-2 text-center">{n}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {LEVELS.flatMap((l) => ['view', 'export', 'print'].map((act, i) => (
              <tr key={`${l.code}-${act}`}>
                {i === 0 && <th scope="row" rowSpan={3} className="px-3 py-2 text-left align-top font-medium text-slate-900">{l.label}<p className="mt-1 text-xs font-normal text-slate-600">{HANDLING[l.code].note}</p></th>}
                <td className="px-3 py-1.5 capitalize text-slate-700">{act}</td>
                {PERSONAS.map(([n, u]) => <td key={n} className="px-3 py-1.5"><Tick ok={HANDLING[l.code][act](u)} label={`${n} ${act} ${l.label}`} /></td>)}
              </tr>
            )))}
          </tbody>
        </table>
      </Card>
      <Alert>Roles that cannot be held together: {INCOMPATIBLE.map(([a, b]) => `${ROLE_LABEL[a]} + ${ROLE_LABEL[b]}`).join('; ')}. Permissions are enforced on every action, not only by hiding buttons.</Alert>
    </div>
  );
}
