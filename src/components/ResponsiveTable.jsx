import { Sk } from './ui';
import { PaginationFooter } from './PaginationFooter';

const MOBILE_SKELETON_ROWS = 5;
const DESKTOP_SKELETON_ROWS = 8;
const MOBILE_SKELETON_KEYS = Array.from({ length: MOBILE_SKELETON_ROWS }, (_, i) => `sk-row-${i}`);
const DESKTOP_SKELETON_KEYS = Array.from({ length: DESKTOP_SKELETON_ROWS }, (_, i) => `sk-row-${i}`);

const MobileSkeletonRow = () => (
  <div className="p-4 space-y-2.5">
    <div className="flex items-start justify-between gap-2">
      <div className="space-y-1.5 flex-1 min-w-0">
        <Sk className="h-4 w-28" />
        <Sk className="h-3 w-20" />
      </div>
      <Sk className="w-6 h-6 rounded shrink-0" />
    </div>
    <div className="flex gap-2">
      <Sk className="h-5 w-18 rounded-full" />
      <Sk className="h-5 w-24 rounded-full" />
    </div>
  </div>
);

export const ResponsiveTable = ({
  columns,
  rows,
  rowKey,
  renderRow,
  renderMobileCard,
  onRowClick,
  loading,
  emptyLabel,
  page, total, limit, onPageChange, onLimitChange, limitOptions,
}) => {
  const start = total === 0 ? 0 : (page - 1) * limit + 1;

  let mobileContent;
  if (loading) {
    mobileContent = (
      <div className="divide-y divide-gray-100">
        {MOBILE_SKELETON_KEYS.map(k => <MobileSkeletonRow key={k} />)}
      </div>
    );
  } else if (rows.length === 0) {
    mobileContent = <p className="text-center py-14 text-gray-400 text-sm">{emptyLabel}</p>;
  } else {
    mobileContent = (
      <div className="divide-y divide-gray-100">
        {rows.map(row => (
          <div key={rowKey(row)} className="p-4 space-y-2.5">
            {renderMobileCard(row)}
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="md:hidden bg-white rounded-xl overflow-hidden shadow-sm">
        {mobileContent}
      </div>

      <div className="hidden md:block bg-white rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-400 text-xs uppercase tracking-wider">
                {columns.map((c) => (
                  <th key={c.header} className={`px-4 py-3 font-semibold ${c.headerAlign ?? 'text-left'} ${c.className ?? ''}`}>{c.header}</th>
                ))}
              </tr>
            </thead>
            {loading ? (
              <tbody>
                {DESKTOP_SKELETON_KEYS.map(k => (
                  <tr key={k} className="border-t border-gray-100">
                    {columns.map((c) => (
                      <td key={c.header} className={`px-4 py-3 ${c.className ?? ''}`}>
                        <Sk className={c.skeletonClassName ?? 'h-4 w-20'} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ) : (
              <tbody>
                {rows.length === 0 ? (
                  <tr><td colSpan={columns.length} className="text-center py-14 text-gray-400">{emptyLabel}</td></tr>
                ) : rows.map((row, i) => (
                  <tr
                    key={rowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`border-t border-gray-100 transition-colors ${onRowClick ? 'hover:bg-sage/40 cursor-pointer' : 'hover:bg-gray-50'}`}
                  >
                    {renderRow(row, i, start)}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      <PaginationFooter
        page={page} total={total} limit={limit} loading={loading}
        onPageChange={onPageChange} onLimitChange={onLimitChange} limitOptions={limitOptions}
      />
    </>
  );
};
