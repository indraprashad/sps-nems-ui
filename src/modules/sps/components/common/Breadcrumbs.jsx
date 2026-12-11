import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { spsPath } from '../../lib/spsPath';

// "Where am I / how do I go back" (NFR 1.3.1c).
// items: [{ label, to? }] - `to` is an SPS-relative path like '/enquiries'.
export function Breadcrumbs({ items, back = true }) {
  const nav = useNavigate();
  return (
    <div className="mb-2 flex flex-wrap items-center gap-3 text-xs">
      {back && (
        <button type="button" onClick={() => nav(-1)}
          className="inline-flex min-h-8 items-center gap-1 rounded px-1.5 font-medium text-emerald-800 hover:bg-emerald-50 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none">
          <ArrowLeft size={14} aria-hidden="true" /> Back
        </button>
      )}
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-slate-600">
          {items.map((it, i) => {
            const last = i === items.length - 1;
            return (
              <li key={`${it.label}-${i}`} className="flex items-center gap-1">
                {it.to && !last
                  ? <Link to={spsPath(it.to)} className="rounded underline-offset-2 hover:text-emerald-800 hover:underline focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none">{it.label}</Link>
                  : <span aria-current={last ? 'page' : undefined} className={last ? 'font-medium text-slate-800' : ''}>{it.label}</span>}
                {!last && <ChevronRight size={12} aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
