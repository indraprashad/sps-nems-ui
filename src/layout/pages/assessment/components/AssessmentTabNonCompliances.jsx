import { AlertTriangle, Archive } from 'lucide-react';
import { Card, Chip } from './AssessmentDetailParts';
import { NC_STATUS_COLORS } from '../assessmentConstants';
import { fmtDate } from '../assessmentUtils';

const AssessmentTabNonCompliances = ({ activeNcs, closedNcs, ncItems, responseByItemId }) => {
  if (!ncItems.length) return (
    <div className="bg-white rounded-xl p-8 text-center text-sm text-gray-400">No non-compliances recorded</div>
  );

  return (
    <div className="space-y-4">
      {activeNcs.length > 0 && (
        <Card title={`Active Non-Compliances (${activeNcs.length})`} color="text-red-500">
          <p className="text-xs text-gray-400 -mt-2">
            These items remain non-compliant until verified in a follow-up assessment.
          </p>
          <div className="space-y-2">
            {activeNcs.map(nc => (
              <div key={nc.id} className="p-3 rounded-xl bg-red-50 border border-red-100">
                <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                    <span className="font-mono text-xs font-bold text-ink">{nc.checklist_item_id}</span>
                    <Chip value={nc.status} colorMap={NC_STATUS_COLORS} />
                  </div>
                  <span className="text-xs text-gray-400">{fmtDate(nc.identified_at)}</span>
                </div>
                {responseByItemId[nc.checklist_item_id]?.question_text && (
                  <p className="text-xs font-medium text-ink ml-5 mb-1">{responseByItemId[nc.checklist_item_id].question_text}</p>
                )}
                {nc.nc_description && <p className="text-xs text-gray-600 leading-relaxed ml-5">{nc.nc_description}</p>}
              </div>
            ))}
          </div>
        </Card>
      )}

      {closedNcs.length > 0 && (
        <Card title="Historical Records" color="text-gray-400"
          action={<span className="flex items-center gap-1 text-xs text-gray-400"><Archive className="w-3.5 h-3.5" /> Audit trail</span>}>
          <p className="text-xs text-gray-400 -mt-2">
            Compliance verified in a follow-up assessment. Retained for audit purposes.
          </p>
          <div className="space-y-2">
            {closedNcs.map(nc => (
              <div key={nc.id} className="p-3 rounded-xl bg-gray-50 border border-gray-100 opacity-75">
                <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-gray-400">{nc.checklist_item_id}</span>
                    <Chip value={nc.status} colorMap={NC_STATUS_COLORS} />
                  </div>
                  <span className="text-xs text-gray-400">{fmtDate(nc.identified_at)}</span>
                </div>
                {responseByItemId[nc.checklist_item_id]?.question_text && (
                  <p className="text-xs font-medium text-gray-500 ml-0 mb-1">{responseByItemId[nc.checklist_item_id].question_text}</p>
                )}
                {nc.nc_description && <p className="text-xs text-gray-400 leading-relaxed">{nc.nc_description}</p>}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};

export default AssessmentTabNonCompliances;
