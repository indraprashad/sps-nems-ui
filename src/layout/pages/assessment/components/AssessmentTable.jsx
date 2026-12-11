import { useState } from 'react';
import { ChevronDown, ChevronRight, Pencil } from 'lucide-react';
import { StatusPill } from './ui';
import { ResponsiveTable } from '../../../../components/ResponsiveTable';
import { ASSESSMENT_TYPE_LABEL, SYNC_STATUS_LABEL, SYNC_STATUS_COLORS, COMPLIANCE_LEVEL_COLORS, PAGE_LIMIT_OPTIONS } from '../assessmentConstants';
import { fmtDate } from '../assessmentUtils';
import { StateBadge } from '../../farm/components/FarmDetailParts';
import { Chip } from './AssessmentDetailParts';
import DeleteDraftButton from './DeleteDraftButton';

const SYNC_STATUS_DISPLAY_LABEL = { ...SYNC_STATUS_LABEL, synced: 'Submitted', queued: 'Pending Sync' };

const effectiveStatus = (a, pendingDraftIds) =>
  a.sync_status === 'draft' && pendingDraftIds?.has(a.id) ? 'queued' : a.sync_status;

const SyncBadge = ({ status }) => (
  <StatusPill label={SYNC_STATUS_DISPLAY_LABEL[status] ?? status} color={SYNC_STATUS_COLORS[status] ?? '#6b7280'} className="capitalize" />
);

const COLUMNS = [
  { header: '#' },
  { header: 'Farmer CID' },
  { header: 'Type' },
  { header: 'Reference No' },
  { header: 'Farmer' },
  { header: 'Specification', className: 'hidden lg:table-cell' },
  { header: 'Inspector', className: 'hidden lg:table-cell' },
  { header: 'Assessed On', className: 'hidden lg:table-cell' },
  { header: 'Status' },
  { header: 'Compliance %' },
  { header: 'Registration Status' },
  { header: 'Action' },
];

// A table has no nesting, so an expanded farm group is just its assessments
// inserted as plain rows directly beneath it.
const buildRows = (farms, openIndex) => {
  const rows = [];
  farms.forEach((farm, index) => {
    rows.push({ kind: 'farm', farm, index });
    if (openIndex === index) {
      farm.assessments.forEach(assessment => rows.push({ kind: 'assessment', assessment, farm }));
    }
  });
  return rows;
};

const AssessmentTable = ({ farms, page, total, limit, loading, pendingDraftIds, canDeleteDraft, onDraftDeleted, onView, onEdit, onPageChange, onLimitChange }) => {
  // Indexed, not keyed by farm_id: the same farm can appear more than once in
  // a page of results, so farm_id alone can't identify a row.
  const [openIndex, setOpenIndex] = useState(null);
  const rows = buildRows(farms, openIndex);

  return (
    <ResponsiveTable
      columns={COLUMNS}
      rows={rows}
      rowKey={row => row.kind === 'farm' ? `farm-${row.farm.farm_id}-${row.index}` : `assessment-${row.assessment.id}`}
      loading={loading}
      emptyLabel="No assessments found"
      page={page} total={total} limit={limit}
      onPageChange={onPageChange} onLimitChange={onLimitChange} limitOptions={PAGE_LIMIT_OPTIONS}
      renderMobileCard={row => {
        if (row.kind === 'farm') {
          const f = row.farm.farm;
          const spec = f?.farm_specification || f?.profile?.farm_specification;
          const latest = row.farm.assessments?.[0];
          const open = openIndex === row.index;
          return (
            <button className="w-full text-left" onClick={() => setOpenIndex(prev => (prev === row.index ? null : row.index))}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-ink text-sm truncate">{f?.profile?.owner_name || f?.application_no || '—'}</p>
                  <p className="text-xs text-gray-400 mt-0.5">CID {f?.farmer_cid || '—'} · Last assessed {fmtDate(row.farm.latest_assessed_at)}</p>
                  {spec && <p className="text-xs text-gray-400 mt-0.5">{spec}</p>}
                  {latest?.inspector_name && <p className="text-xs text-gray-400 mt-0.5">Inspector: {latest.inspector_name}</p>}
                </div>
                <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 mt-1 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
              </div>
              <div className="flex items-center gap-2 flex-wrap mt-2">
                {f?.profile?.registration_status && <StateBadge state={f.profile.registration_status} />}
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-forest-2/10 text-forest-2 whitespace-nowrap">
                  {row.farm.assessment_count} assessment{row.farm.assessment_count === 1 ? '' : 's'}
                </span>
              </div>
            </button>
          );
        }
        const a = row.assessment;
        const isPending = pendingDraftIds?.has(a.id);
        return (
          <>
            <div className="flex items-start justify-between gap-3 pl-3">
              <div className="min-w-0">
                <p className="font-semibold text-ink text-sm">{ASSESSMENT_TYPE_LABEL[a.assessment_type] ?? a.assessment_type}</p>
                {a.reference_no && <p className="text-xs text-gray-400 mt-0.5">Ref: {a.reference_no}</p>}
                <p className="text-xs text-gray-400 mt-0.5">{a.inspector_name || '—'}{a.inspector_office ? ` · ${a.inspector_office}` : ''} · {fmtDate(a.assessed_at)}</p>
              </div>
              <SyncBadge status={effectiveStatus(a, pendingDraftIds)} />
            </div>
            {(a.compliance_percentage != null || a.compliance_level) && (
              <div className="pl-3">
                <Chip value={a.compliance_level} colorMap={COMPLIANCE_LEVEL_COLORS} label={`${a.compliance_percentage ?? '—'}%`} />
              </div>
            )}
            <div className="flex items-center gap-1.5 flex-wrap pl-3">
              {isPending && onEdit && (
                <button
                  onClick={() => onEdit(a)}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors whitespace-nowrap flex items-center gap-1"
                >
                  <Pencil className="w-3 h-3" /> Continue Editing
                </button>
              )}
              {canDeleteDraft?.(a) && <DeleteDraftButton assessment={a} onDeleted={onDraftDeleted} />}
              <button
                onClick={() => onView(a)}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-forest-2/10 text-forest-2 hover:bg-forest-2 hover:text-white transition-colors whitespace-nowrap"
              >
                View Details
              </button>
            </div>
          </>
        );
      }}
      renderRow={row => {
        if (row.kind === 'farm') {
          const f = row.farm.farm;
          const open = openIndex === row.index;
          const number = (page - 1) * limit + row.index + 1;
          const latest = row.farm.assessments?.[0];
          return (
            <>
              <td className="px-4 py-3 text-gray-400 text-xs">{number}</td>
              <td className="px-4 py-3 text-gray-500">{f?.farmer_cid || '—'}</td>
              <td className="px-4 py-3 font-semibold text-ink">
                {latest ? (ASSESSMENT_TYPE_LABEL[latest.assessment_type] ?? latest.assessment_type) : '—'}
              </td>
              <td className="px-4 py-3 text-gray-500">{latest?.reference_no || '—'}</td>
              <td className="px-4 py-3 text-gray-600">
                <p className="font-medium text-ink">{f?.profile?.owner_name || f?.application_no || '—'}</p>
                <p className="text-xs text-gray-400 mt-0.5">{f?.application_no || '—'}</p>
              </td>
              <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{f?.farm_specification || f?.profile?.farm_specification || '—'}</td>
              <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">
                <p className="text-ink font-medium">{latest?.inspector_name || '—'}</p>
                <p className="text-xs text-gray-400 mt-0.5">{latest?.inspector_office || '—'}</p>
              </td>
              <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{fmtDate(row.farm.latest_assessed_at)}</td>
              <td className="px-4 py-3">{latest && <SyncBadge status={effectiveStatus(latest, pendingDraftIds)} />}</td>
              <td className="px-4 py-3">
                {(latest?.compliance_percentage != null || latest?.compliance_level) && (
                  <Chip value={latest.compliance_level} colorMap={COMPLIANCE_LEVEL_COLORS} label={`${latest.compliance_percentage ?? '—'}%`} />
                )}
              </td>
              <td className="px-4 py-3">
                {f?.profile?.registration_status && <StateBadge state={f.profile.registration_status} />}
              </td>
              <td className="px-4 py-3">
                <button
                  onClick={() => setOpenIndex(prev => (prev === row.index ? null : row.index))}
                  className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-forest-2/10 text-forest-2 hover:bg-forest-2 hover:text-white transition-colors whitespace-nowrap"
                >
                  {row.farm.assessment_count} Assessment{row.farm.assessment_count === 1 ? '' : 's'} Conducted
                  {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>
              </td>
            </>
          );
        }

        const a = row.assessment;
        const isPending = pendingDraftIds?.has(a.id);
        return (
          <>
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200" />
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200 text-gray-500">{row.farm.farm?.farmer_cid || '—'}</td>
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200 text-ink">{ASSESSMENT_TYPE_LABEL[a.assessment_type] ?? a.assessment_type}</td>
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200 text-gray-500">{a.reference_no || '—'}</td>
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200 text-gray-400 text-xs">↳ individual assessment</td>
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200 hidden lg:table-cell" />
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200 text-gray-500 hidden lg:table-cell">
              <p className="text-ink font-medium">{a.inspector_name || '—'}</p>
              <p className="text-xs text-gray-400 mt-0.5">{a.inspector_office || '—'}</p>
            </td>
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200 text-gray-500 hidden lg:table-cell">{fmtDate(a.assessed_at)}</td>
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200"><SyncBadge status={effectiveStatus(a, pendingDraftIds)} /></td>
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200">
              {(a.compliance_percentage != null || a.compliance_level) && (
                <Chip value={a.compliance_level} colorMap={COMPLIANCE_LEVEL_COLORS} label={`${a.compliance_percentage ?? '—'}%`} />
              )}
            </td>
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200" />
            <td className="px-4 py-3 bg-yellow-50 border-y-2 border-yellow-200">
              <div className="flex items-center gap-1.5">
                {isPending && onEdit && (
                  <button
                    onClick={() => onEdit(a)}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors whitespace-nowrap flex items-center gap-1"
                  >
                    <Pencil className="w-3 h-3" /> Edit
                  </button>
                )}
                {canDeleteDraft?.(a) && <DeleteDraftButton assessment={a} onDeleted={onDraftDeleted} />}
                <button
                  onClick={() => onView(a)}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-forest-2/10 text-forest-2 hover:bg-forest-2 hover:text-white transition-colors whitespace-nowrap"
                >
                  View Details
                </button>
              </div>
            </td>
          </>
        );
      }}
    />
  );
};

export default AssessmentTable;
