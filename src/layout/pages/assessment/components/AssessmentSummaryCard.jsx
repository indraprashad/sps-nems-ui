import { useState } from 'react';
import { GitBranch, ChevronDown } from 'lucide-react';
import { StatusPill } from './ui';
import { Chip } from './AssessmentDetailParts';
import {
  ASSESSMENT_TYPE_LABEL, SYNC_STATUS_LABEL, SYNC_STATUS_COLORS,
  PERFORMANCE_BAND_COLORS, RISK_CATEGORY_COLORS, COMPLIANCE_LEVEL_COLORS,
} from '../assessmentConstants';
import { NC_STATUS_ACTIVE } from '../../non-compliance/nonComplianceConstants';
import { fmtDateTime, fmtRelative } from '../assessmentUtils';
import { useNow } from '../../../../hooks/useNow';
import FarmAssessmentDetail from '../../farm/components/FarmAssessmentDetail';

const SYNC_STATUS_DISPLAY_LABEL = { ...SYNC_STATUS_LABEL, synced: 'Submitted' };

const AssessmentSummaryCard = ({ assessment: a }) => {
  const [open, setOpen] = useState(false);
  const now = useNow();
  const activeNcCount = (a.non_compliances ?? []).filter(nc => nc.status === NC_STATUS_ACTIVE).length;
  return (
    <div className="border border-gray-100 rounded-xl p-4 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-ink text-sm">{ASSESSMENT_TYPE_LABEL[a.assessment_type] ?? a.assessment_type}</p>
          <p className="text-xs text-gray-400 mt-0.5">
            Assessed {fmtDateTime(a.assessed_at)} ({fmtRelative(a.assessed_at, now)}){a.inspector_name && ` by ${a.inspector_name}`}
          </p>
          <p className="text-xs text-gray-400">
            Created {fmtDateTime(a.created_at)} ({fmtRelative(a.created_at, now)})
          </p>
        </div>
        <button
          onClick={() => setOpen(o => !o)}
          className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-forest-2/10 text-forest-2 hover:bg-forest-2 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          {open ? 'Hide Details' : 'View Details'}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <StatusPill
          label={SYNC_STATUS_DISPLAY_LABEL[a.sync_status] ?? a.sync_status}
          color={SYNC_STATUS_COLORS[a.sync_status] ?? '#6b7280'}
          className="capitalize"
        />
        {a.performance_band && <Chip value={a.performance_band} colorMap={PERFORMANCE_BAND_COLORS} />}
        {a.risk_category && <Chip value={a.risk_category} colorMap={RISK_CATEGORY_COLORS} label={`${a.risk_category} risk`} />}
        {a.compliance_level && (
          <Chip value={a.compliance_level} colorMap={COMPLIANCE_LEVEL_COLORS} label={`${a.compliance_percentage ?? '—'}% compliant`} />
        )}
        {activeNcCount > 0 && (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 whitespace-nowrap">
            {activeNcCount} active NC{activeNcCount === 1 ? '' : 's'}
          </span>
        )}
        {a.parent_assessment_id && (
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <GitBranch className="w-3 h-3" /> Follow-up
          </span>
        )}
      </div>
      {open && <FarmAssessmentDetail assessment={a} />}
    </div>
  );
};

export default AssessmentSummaryCard;
