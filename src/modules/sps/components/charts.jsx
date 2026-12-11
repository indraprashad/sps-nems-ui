import { cls } from '../lib/utils';

export function Stat({ label, value, sub, tone = 'slate', onClick }) {
  const ring = { slate: 'border-slate-300', green: 'border-emerald-400', amber: 'border-amber-400', red: 'border-red-400', blue: 'border-sky-400' };
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick}
      className={cls('rounded-lg border-l-4 bg-white p-4 text-left shadow-sm', ring[tone],
        onClick && 'hover:shadow focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none')}>
      <div className="text-xs font-medium tracking-wide text-slate-600 uppercase">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-slate-900">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-600">{sub}</div>}
    </Tag>
  );
}

// Screen-reader equivalent of a chart (WCAG 1.1.1): the numbers as a table.
const SrTable = ({ caption, items }) => (
  <table className="sr-only">
    <caption>{caption}</caption>
    <tbody>{items.map((i, idx) => <tr key={`${i.label}-${idx}`}><th scope="row">{i.label}</th><td>{i.value}</td></tr>)}</tbody>
  </table>
);

/** Horizontal bars — values may be strings like "<3" when suppressed. */
export function BarList({ items, fmt = (v) => v, caption = 'Chart data' }) {
  const max = Math.max(1, ...items.map((i) => (typeof i.value === 'number' ? i.value : 0)));
  if (!items.length) return <div className="py-4 text-center text-sm text-slate-600">No data</div>;
  return (
    <div className="space-y-2">
      <SrTable caption={caption} items={items.map((i) => ({ ...i, value: fmt(i.value) }))} />
      {items.map((i, idx) => (
        <div key={`${i.label}-${idx}`} aria-hidden="true">
          <div className="flex justify-between text-xs text-slate-700"><span>{i.label}</span><span className="font-medium">{fmt(i.value)}</span></div>
          <div className="mt-1 h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${typeof i.value === 'number' ? (i.value / max) * 100 : 4}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Column chart; with many columns only every nth label is printed so they fit.
export function ColumnChart({ items, caption = 'Chart data' }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  const every = Math.ceil(items.length / 8);
  return (
    <div>
      <SrTable caption={caption} items={items} />
      <div className="flex h-40 items-end gap-1" aria-hidden="true">
        {items.map((i, idx) => (
          <div key={`${i.label}-${idx}`} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${i.label}: ${i.value}`}>
            {items.length <= 16 && <span className="text-xs font-medium text-slate-700">{i.value}</span>}
            <div className="w-full rounded-t bg-emerald-600" style={{ height: `${(i.value / max) * 110 + 2}px` }} />
            <span className="h-3 truncate text-[10px] text-slate-600">{idx % every === 0 ? i.label : ''}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
