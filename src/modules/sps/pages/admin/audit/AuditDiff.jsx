/** Plain-language before → after view of an audit entry (no raw JSON). */
import { diffRows } from './diffRows';

export default function AuditDiff({ before, after }) {
  const rows = diffRows(before, after);
  if (!rows.length) return <span className="text-xs text-slate-500">—</span>;
  return (
    <ul className="space-y-0.5 text-xs">
      {rows.slice(0, 6).map((r) => (
        <li key={r.field}>
          <span className="font-medium text-slate-700">{r.field}:</span>{' '}
          <span className="text-red-700 line-through decoration-red-300">{r.from}</span>{' '}→{' '}
          <span className="text-emerald-800">{r.to}</span>
        </li>
      ))}
      {rows.length > 6 && <li className="text-slate-500">+{rows.length - 6} more change(s)</li>}
    </ul>
  );
}
