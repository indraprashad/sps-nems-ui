import { useRef } from 'react';
import { cls } from '../../lib/utils';

// Data table. When rows open a record, each row is keyboard operable
// (Tab to it, Enter/Space opens) and announced as a link. The scroll
// container is a focusable, labelled region so keyboard users can scroll it.
export function Table({ columns, rows, empty = 'No records found', rowKey = 'id', onRowClick, rowClass, label = 'Data table', rowLabel }) {
  const regionRef = useRef(null);
  const onKey = (e, r) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onRowClick(r); }
  };
  return (
    <div ref={regionRef} role="region" aria-label={label} tabIndex={0}
      className="overflow-x-auto focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <caption className="sr-only">{label}</caption>
        <thead className="bg-slate-50">
          <tr>{columns.map((c) => (
            <th key={c.key} scope="col" className={cls('px-3 py-2 text-left text-xs font-semibold tracking-wide text-slate-700 uppercase', c.thClass)}>{c.label}</th>
          ))}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows.length === 0 && <tr><td colSpan={columns.length} className="px-3 py-8 text-center text-slate-600">{empty}</td></tr>}
          {rows.map((r) => (
            <tr key={r[rowKey]}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              onKeyDown={onRowClick ? (e) => onKey(e, r) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              role={onRowClick ? 'link' : undefined}
              aria-label={onRowClick && rowLabel ? rowLabel(r) : undefined}
              className={cls(onRowClick && 'cursor-pointer hover:bg-emerald-50/50 focus-visible:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-600', rowClass?.(r))}>
              {columns.map((c) => <td key={c.key} className={cls('px-3 py-2 align-top text-slate-700', c.tdClass)}>{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ARIA tabs: tablist/tab/aria-selected, roving tabindex, arrow/Home/End keys.
export function Tabs({ tabs, value, onChange, label = 'Views' }) {
  const refs = useRef([]);
  const move = (e, i) => {
    const last = tabs.length - 1;
    const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onChange(tabs[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className="mb-4 flex flex-wrap gap-1 border-b border-slate-200">
      {tabs.map((t, i) => {
        const selected = value === t.value;
        return (
          <button key={t.value} ref={(el) => { refs.current[i] = el; }} type="button" role="tab"
            aria-selected={selected} tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.value)} onKeyDown={(e) => move(e, i)}
            className={cls('-mb-px min-h-9 border-b-2 px-3 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none',
              selected ? 'border-emerald-700 text-emerald-800' : 'border-transparent text-slate-600 hover:text-slate-900')}>
            {t.label}{t.count != null && <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 text-xs text-slate-700">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
