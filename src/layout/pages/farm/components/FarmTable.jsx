import { StatusPill } from './ui';
import { ResponsiveTable } from '../../../../components/ResponsiveTable';
import { PAGE_LIMIT_OPTIONS, ASSESSMENT_YEAR_STATUS_LABEL, ASSESSMENT_YEAR_STATUS_COLORS } from '../farmConstants';
import { ASSESSMENT_TYPE_LABEL } from '../../assessment/assessmentConstants';

const AssessedBadge = ({ assessmentYearStatus }) => (
  <StatusPill
    label={ASSESSMENT_YEAR_STATUS_LABEL[assessmentYearStatus] ?? 'Not Assessed'}
    color={ASSESSMENT_YEAR_STATUS_COLORS[assessmentYearStatus] ?? '#dc2626'}
  />
);

const REGISTRATION_TYPE_FALLBACK = {
  non_registered: 'Non Registered',
  deregistered: 'Deregistered',
};

const COLUMNS = [
  { header: '#', skeletonClassName: 'h-3 w-4' },
  { header: 'CID', skeletonClassName: 'h-4 w-28' },
  { header: 'Name', skeletonClassName: 'h-4 w-24' },
  { header: 'Dzongkhag', className: 'hidden lg:table-cell', skeletonClassName: 'h-4 w-20' },
  { header: 'Gewog / Village', className: 'hidden lg:table-cell', skeletonClassName: 'h-4 w-28' },
  { header: 'Assessment State', skeletonClassName: 'h-5 w-20 rounded-full, text-center' },
  { header: 'Assessment Type', className: 'hidden lg:table-cell', skeletonClassName: 'h-4 w-20' },
  { header: 'Reg. Type', className: 'hidden xl:table-cell', skeletonClassName: 'h-4 w-20' },
  { header: 'Actions', skeletonClassName: 'w-4 h-4 rounded' },
];

const ViewButton = ({ onClick, className = '' }) => (
  <button
    onClick={onClick}
    className={`text-xs font-semibold px-3 py-1.5 rounded-lg bg-forest-2/10 text-forest-2 hover:bg-forest-2 hover:text-white transition-colors whitespace-nowrap ${className}`}
  >
    View Details
  </button>
);

const FarmTable = ({ farms, page, total, limit, loading, onView, onPageChange, onLimitChange }) => (
  <ResponsiveTable
    columns={COLUMNS}
    rows={farms}
    rowKey={f => f.id}
    loading={loading}
    emptyLabel="No farms found"
    page={page} total={total} limit={limit}
    onPageChange={onPageChange} onLimitChange={onLimitChange} limitOptions={PAGE_LIMIT_OPTIONS}
    renderMobileCard={f => (
      <>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold text-ink text-sm truncate">{f.profile?.owner_name || '—'}</p>
            <p className="text-xs text-gray-500 mt-0.5 truncate">{f.profile?.owner_cid || '—'}</p>
            <p className="text-xs text-gray-400 mt-0.5 truncate">
              {[f.location?.dzongkhag, f.location?.gewog, f.location?.village].filter(Boolean).join(' / ') || '—'}
            </p>
          </div>
          <ViewButton onClick={() => onView(f)} className="shrink-0" />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <AssessedBadge assessmentYearStatus={f.assessment_year_status} />
          {f.last_assessed_year && (
            <span className="text-xs text-gray-400">Last: {f.last_assessed_year}</span>
          )}
          {f.is_assessed && f.assessment_type && (
            <span className="text-xs text-gray-400">{ASSESSMENT_TYPE_LABEL[f.assessment_type] ?? f.assessment_type}</span>
          )}
          <span className="text-xs text-gray-400 capitalize">{f.farm_registration_type ?? REGISTRATION_TYPE_FALLBACK[f.profile?.registration_status] ?? 'PPFRS'}</span>
        </div>
      </>
    )}
    renderRow={(f, i, start) => (
      <>
        <td className="px-4 py-3 text-gray-400 text-xs">{start + i}</td>
        <td className="px-4 py-3 font-semibold text-ink">
          {f.profile?.owner_cid || '—'}
        </td>
        <td className="px-4 py-3 text-gray-600">{f.profile?.owner_name || '—'}</td>
        <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{f.location?.dzongkhag || '—'}</td>
        <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">
          {[f.location?.gewog, f.location?.village].filter(Boolean).join(' / ') || '—'}
        </td>
        <td className="px-4 py-3">
          <div className="flex flex-col gap-1">
            <AssessedBadge assessmentYearStatus={f.assessment_year_status} />
            {f.last_assessed_year && (
              <span className="text-xs text-gray-400">Last: {f.last_assessed_year}</span>
            )}
          </div>
        </td>
        <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">
          {f.is_assessed ? (ASSESSMENT_TYPE_LABEL[f.assessment_type] ?? f.assessment_type ?? '—') : '—'}
        </td>
        <td className="px-4 py-3 text-gray-500 capitalize hidden xl:table-cell">{f.farm_registration_type ?? REGISTRATION_TYPE_FALLBACK[f.profile?.registration_status] ?? 'PPFRS'}</td>
        <td className="px-4 py-3"><ViewButton onClick={() => onView(f)} /></td>
      </>
    )}
  />
);

export default FarmTable;
