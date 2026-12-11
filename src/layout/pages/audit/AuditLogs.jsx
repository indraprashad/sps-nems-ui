import { motion } from 'motion/react';
import AuditLogFilters from './components/AuditLogFilters';
import AuditLogTable from './components/AuditLogTable';
import { DEFAULT_PAGE_LIMIT } from './auditConstants';
import useAuditLogs from './components/useAuditLogs';

const AuditLogs = () => {
  const {
    logs, total, page, limit, eventType, dateFrom, dateTo, loading,
    setFilter, setParam,
  } = useAuditLogs();

  return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1400px] mx-auto space-y-4"
      >
        <div className="bg-white rounded-xl p-5">
          <h2 className="text-2xl font-bold text-ink">Audit Logs</h2>
          <p className="text-sm text-gray-400 mt-0.5">Read-only trail of who did what, and when</p>
        </div>

        <AuditLogFilters
          eventType={eventType}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onEventTypeChange={v => setFilter('event_type', v)}
          onDateFromChange={v => setFilter('date_from', v)}
          onDateToChange={v => setFilter('date_to', v)}
        />

        <AuditLogTable
          logs={logs}
          page={page}
          total={total}
          limit={limit}
          loading={loading}
          onPageChange={p => setParam({ page: p === 1 ? '' : p })}
          onLimitChange={val => setParam({ limit: val === DEFAULT_PAGE_LIMIT ? '' : val, page: '' })}
        />
      </motion.div>
    </div>
  );
};

export default AuditLogs;
