import { StatusPill } from './ui';
import { ResponsiveTable } from '../../../../components/ResponsiveTable';
import { humanizeEventType, eventTypeColor, PAGE_LIMIT_OPTIONS } from '../auditConstants';

const EventBadge = ({ eventType }) => (
  <StatusPill label={humanizeEventType(eventType)} color={eventTypeColor(eventType)} />
);

const COLUMNS = [
  { header: 'Sl.No', skeletonClassName: 'h-4 w-8' },
  { header: 'Time', skeletonClassName: 'h-4 w-32' },
  { header: 'Event', skeletonClassName: 'h-5 w-32 rounded-full' },
  { header: 'User', skeletonClassName: 'h-4 w-28' },
  { header: 'IP Address', className: 'hidden lg:table-cell', skeletonClassName: 'h-4 w-24' },
];

const AuditLogTable = ({ logs, page, total, limit, loading, onPageChange, onLimitChange }) => (
  <ResponsiveTable
    columns={COLUMNS}
    rows={logs}
    rowKey={l => l.id}
    loading={loading}
    emptyLabel="No audit events found"
    page={page} total={total} limit={limit}
    onPageChange={onPageChange} onLimitChange={onLimitChange} limitOptions={PAGE_LIMIT_OPTIONS}
    renderMobileCard={l => (
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-ink text-sm truncate">{l.username ?? '—'}</p>
          <p className="text-xs text-gray-400 mt-0.5">{new Date(l.created_at).toLocaleString()}</p>
        </div>
        <EventBadge eventType={l.event_type} />
      </div>
    )}
    renderRow={(l, i, start) => (
      <>
        <td className="px-4 py-3 text-gray-400 text-xs">{start + i}</td>
        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
        <td className="px-4 py-3"><EventBadge eventType={l.event_type} /></td>
        <td className="px-4 py-3 font-semibold text-ink">{l.username ?? '—'}</td>
        <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{l.ip_address ?? '—'}</td>
      </>
    )}
  />
);

export default AuditLogTable;
