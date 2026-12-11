import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { StatusPill, Sk } from './ui';
import { PaginationFooter } from '../../../../components/PaginationFooter';
import { NC_STATUS_COLORS, PAGE_LIMIT_OPTIONS } from '../nonComplianceConstants';
import { FARM_TYPE_LABEL } from '../../farm/farmConstants';
import { fmtDate } from '../../assessment/assessmentUtils';

const StatusBadge = ({ status }) => (
  <StatusPill label={status} color={NC_STATUS_COLORS[status] ?? '#6b7280'} className="capitalize" />
);

const OverdueBadge = ({ isOverdue, daysOverdue }) => {
  if (!isOverdue) return <span className="text-xs text-gray-400">—</span>;
  return (
    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 whitespace-nowrap">
      {daysOverdue} day{daysOverdue === 1 ? '' : 's'} overdue
    </span>
  );
};

const SKELETON_GROUP_KEYS = ['sk-group-1', 'sk-group-2', 'sk-group-3', 'sk-group-4', 'sk-group-5', 'sk-group-6'];

const SkeletonGroup = () => (
  <div className="p-4 space-y-2.5">
    <div className="flex items-start justify-between gap-2">
      <div className="space-y-1.5 flex-1 min-w-0">
        <Sk className="h-4 w-40" />
        <Sk className="h-3 w-28" />
      </div>
      <Sk className="w-16 h-6 rounded-full" />
    </div>
  </div>
);

const FarmGroup = ({ farm, open, onToggle }) => (
  <div className="border-t border-gray-100 first:border-t-0">
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-gray-50 transition-colors"
    >
      <div className="min-w-0">
        <p className="font-semibold text-ink text-sm truncate">{farm.owner_name || farm.application_no || '—'}</p>
        {(farm.owner_cid || farm.application_no) && (
          <p className="text-xs text-gray-400 mt-0.5 truncate">
            {[farm.owner_cid, farm.application_no].filter(Boolean).join(' · ')}
          </p>
        )}
        <p className="text-xs text-gray-400 mt-0.5 truncate">
          {[farm.dzongkhag_name, FARM_TYPE_LABEL[farm.farm_type] ?? farm.farm_type].filter(Boolean).join(' · ')}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 whitespace-nowrap">
          {farm.active_nc_count} active
        </span>
        {farm.max_days_overdue > 0 && (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-600 whitespace-nowrap">
            {farm.max_days_overdue}d overdue
          </span>
        )}
        <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </div>
    </button>
    {open && (
      <div className="divide-y divide-yellow-100 bg-yellow-50">
        {farm.ncs.map(nc => (
          <div
            key={nc.id}
            className="px-4 py-3 pl-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm text-gray-700">{nc.question_text || nc.nc_description}</p>
              <p className="text-xs text-gray-400 mt-0.5">{nc.checklist_item_id} · {fmtDate(nc.identified_at)}</p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
              <StatusBadge status={nc.status} />
              {nc.is_critical && (
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-600">Critical</span>
              )}
              <OverdueBadge isOverdue={nc.is_overdue} daysOverdue={nc.days_overdue} />
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

const NonComplianceTable = ({ items, page, total, limit, loading, onPageChange, onLimitChange }) => {
  const [openFarmId, setOpenFarmId] = useState(null);

  let content;
  if (loading) {
    content = (
      <div className="divide-y divide-gray-100">
        {SKELETON_GROUP_KEYS.map(k => <SkeletonGroup key={k} />)}
      </div>
    );
  } else if (items.length === 0) {
    content = <p className="text-center py-14 text-gray-400 text-sm">No non-compliances found</p>;
  } else {
    content = items.map(farm => (
      <FarmGroup
        key={farm.farm_id}
        farm={farm}
        open={openFarmId === farm.farm_id}
        onToggle={() => setOpenFarmId(prev => (prev === farm.farm_id ? null : farm.farm_id))}
      />
    ));
  }

  return (
    <>
      <div className="bg-white rounded-xl overflow-hidden shadow-sm">
        {content}
      </div>

      <PaginationFooter
        page={page} total={total} limit={limit} loading={loading}
        onPageChange={onPageChange} onLimitChange={onLimitChange} limitOptions={PAGE_LIMIT_OPTIONS}
      />
    </>
  );
};

export default NonComplianceTable;
