// Readable before/after values for change logs (instead of raw JSON).
const NAMES = {
  name: 'Name', code: 'Code', active: 'Status', sortOrder: 'Order', effectiveFrom: 'Effective from',
  effectiveTo: 'Effective to', parentId: 'Parent', parent: 'Parent', replacedBy: 'Replaced by',
  subject: 'Subject', body: 'Message',
};
const fmt = (k, v) => {
  if (k === 'active') return v ? 'Active' : 'Inactive';
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

export default function ChangeValues({ value }) {
  if (value === null || value === undefined) return <span className="text-slate-600">—</span>;
  if (typeof value !== 'object') return <span className="text-xs">{String(value)}</span>;
  const entries = Object.entries(value).filter(([k]) => k !== 'id' && k !== 'type');
  if (!entries.length) return <span className="text-slate-600">—</span>;
  return (
    <dl className="max-w-xs text-xs">
      {entries.map(([k, v]) => (
        <div key={k} className="flex gap-1"><dt className="text-slate-600">{NAMES[k] ?? k}:</dt><dd className="break-words text-slate-900">{fmt(k, v)}</dd></div>
      ))}
    </dl>
  );
}
