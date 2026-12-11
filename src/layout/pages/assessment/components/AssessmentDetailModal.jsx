import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal, Btn } from './ui';
import { submitAssessment } from '../../../../services/assessmentServices';
import {
  ASSESSMENT_TYPE_LABEL, SYNC_STATUS_COLORS, PERFORMANCE_BAND_COLORS,
  SCORE_LABELS, SCORE_COLORS, NC_THRESHOLD,
} from '../assessmentConstants';
import { fmtDateTime as fmtDate, shortId } from '../assessmentUtils';

const Row = ({ label, value }) => (
  <div className="flex justify-between py-1.5 border-b border-gray-50 text-sm last:border-0">
    <span className="text-gray-400 font-medium shrink-0 mr-4">{label}</span>
    <span className="text-ink font-semibold text-right break-all">{value ?? '—'}</span>
  </div>
);

const Badge = ({ value, colorMap }) => (
  <span
    className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize"
    style={{ background: `${colorMap[value] ?? '#6b7280'}18`, color: colorMap[value] ?? '#6b7280' }}
  >
    {value ?? '—'}
  </span>
);

const Section = ({ title, children }) => (
  <div>
    <p className="text-xs font-bold text-forest-2 uppercase tracking-widest mb-2">{title}</p>
    {children}
  </div>
);



const AssessmentDetailModal = ({ open, onClose, assessment, onRefresh }) => {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await submitAssessment(assessment.id);
      onRefresh();
      onClose();
    } catch { /* ApiUtils already showed the error. */ } finally { setSubmitting(false); }
  };

  if (!assessment) return null;
  const scoring = assessment.scoring_summary;

  const scoredItems = (assessment.responses ?? []).filter(r => r.score !== null);
  const naItems = (assessment.responses ?? []).filter(r => r.score === null);
  const ncItems = scoredItems.filter(r => Number(r.score) <= NC_THRESHOLD);
  const compliantItems = scoredItems.filter(r => Number(r.score) > NC_THRESHOLD);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Assessment Details"
      footer={
        <>
          <Btn variant="outline" onClick={onClose}>Close</Btn>
          {assessment.sync_status === 'draft' && (
            <Btn loading={submitting} onClick={handleSubmit}>Submit Assessment</Btn>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <Section title="Basic Info">
          <Row label="Type" value={ASSESSMENT_TYPE_LABEL[assessment.assessment_type] ?? assessment.assessment_type} />
          <Row label="Farm ID" value={<span className="font-mono text-xs">{shortId(assessment.farm_id)}</span>} />
          <Row label="Inspector Office" value={assessment.inspector_office} />
          <Row label="Checklist Version" value={assessment.checklist_version} />
          <Row label="Assessed On" value={fmtDate(assessment.assessed_at)} />
          <Row label="Animals Present" value={assessment.animals_present} />
          <Row label="Sync Status" value={<Badge value={assessment.sync_status} colorMap={SYNC_STATUS_COLORS} />} />
          <Row label="PPFRS Push" value={assessment.ppfrs_push_status} />
          <Row label="Created At" value={fmtDate(assessment.created_at)} />
        </Section>

        {assessment.overall_observation && (
          <Section title="Overall Observation / Recommendation">
            <p className="text-sm text-ink whitespace-pre-wrap">{assessment.overall_observation}</p>
          </Section>
        )}

        {scoring && (
          <Section title="Scoring Summary">
            <Row label="Overall Score" value={scoring.overall_score != null ? Number(scoring.overall_score).toFixed(2) : null} />
            <Row label="Performance" value={<Badge value={scoring.performance_band} colorMap={PERFORMANCE_BAND_COLORS} />} />
            <Row label="Risk Category" value={scoring.risk_category} />
            <Row label="Compliance" value={scoring.compliance_status} />
            <Row label="Non-compliances" value={scoring.nc_count} />
          </Section>
        )}

        {ncItems.length > 0 && (
          <Section title={`Non-Compliant Items (${ncItems.length})`}>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {ncItems.map((r) => (
                <div key={r.checklist_item_id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-red-50 border border-red-100">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    <span className="text-gray-600 font-mono text-xs truncate">{r.checklist_item_id}</span>
                  </div>
                  <span
                    className="text-xs font-bold shrink-0 px-2 py-0.5 rounded-full"
                    style={{ color: SCORE_COLORS[r.score], background: `${SCORE_COLORS[r.score]}18` }}
                  >
                    {SCORE_LABELS[r.score] ?? r.score}
                  </span>
                </div>
              ))}
            </div>
          </Section>
        )}

        {naItems.length > 0 && (
          <Section title={`N/A Items (${naItems.length})`}>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {naItems.map((r) => (
                <div key={r.checklist_item_id} className="p-2 rounded-lg bg-gray-50 border border-gray-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-500 font-mono text-xs truncate">{r.checklist_item_id}</span>
                    <span className="text-xs font-bold text-gray-400 shrink-0">N/A</span>
                  </div>
                  {r.observation && <p className="mt-1 text-xs text-gray-500 italic">{r.observation}</p>}
                </div>
              ))}
            </div>
          </Section>
        )}

        {compliantItems.length > 0 && (
          <Section title={`Compliant Items (${compliantItems.length})`}>
            <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
              {compliantItems.map((r) => (
                <div key={r.checklist_item_id} className="flex items-center justify-between gap-2 py-1.5 border-b border-gray-50 last:border-0">
                  <span className="text-gray-500 font-mono text-xs flex-1 truncate">{r.checklist_item_id}</span>
                  <span
                    className="text-xs font-bold shrink-0"
                    style={{ color: SCORE_COLORS[r.score] }}
                  >
                    {SCORE_LABELS[r.score] ?? r.score}
                  </span>
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>
    </Modal>
  );
};

export default AssessmentDetailModal;
