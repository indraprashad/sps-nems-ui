import { Btn } from './ui';

export const PaginationFooter = ({ page, total, limit, loading, onPageChange, onLimitChange, limitOptions }) => {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="bg-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-gray-500">{loading ? '—' : `${start}–${end} of ${total}`}</p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 hidden sm:inline whitespace-nowrap">Rows per page:</span>
          <select
            value={limit}
            onChange={e => onLimitChange(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-forest-2/30 focus:border-forest-2 transition"
          >
            {limitOptions.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <Btn variant="outline" disabled={loading || page === 1} onClick={() => onPageChange(page - 1)}>Prev</Btn>
          <Btn variant="outline" disabled={loading || page >= totalPages} onClick={() => onPageChange(page + 1)}>Next</Btn>
        </div>
      </div>
    </div>
  );
};
