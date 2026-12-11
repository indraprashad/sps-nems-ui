import { useNavigate } from 'react-router-dom';
import { ArrowLeft, GitBranch, BellRing, UploadCloud, FileDown } from 'lucide-react';
import { Btn } from './ui';
import DraftActions from './DraftActions';
import { Chip } from './AssessmentDetailParts';
import { ASSESSMENT_TYPE_LABEL, SYNC_STATUS_COLORS, PPFRS_PUSH_STATUS_LABEL, PPFRS_PUSH_STATUS_COLORS } from '../assessmentConstants';
import { fmtDateTime } from '../assessmentUtils';
import { WRITE_ROLES, ROLE_SUPERVISOR, ROLE_FOCAL_OFFICER } from '../../users/userConstants';
import { NC_STATUS_ACTIVE } from '../../non-compliance/nonComplianceConstants';

const AssessmentDetailHeader = ({
  assessment, user,
  submitting, notifying, pushingPpfrs, downloadingNotice, downloadingComplianceReport, downloadingSuspensionReport,
  onSubmit, onNotifyNc, onPushToPpfrs, onDownloadNotice, onDownloadComplianceReport, onDownloadSuspensionReport,
}) => {
  const navigate = useNavigate();

  const ncItems = assessment.non_compliances ?? [];
  const activeNcs = ncItems.filter(nc => nc.status === NC_STATUS_ACTIVE);
  const canDownloadNotice = ncItems.length > 0;
  // A farm found compliant on its first assessment needs no follow-up, so it
  // gets its biosecurity clearance straight away (the server issues it for any
  // submitted assessment scored compliant).
  const canDownloadComplianceReport = assessment.assessment_type === 'follow_up'
    ? ncItems.length === 0
    : assessment.sync_status === 'synced' && assessment.compliance_status === 'compliant';
  const canDownloadSuspensionReport = assessment.assessment_type === 'follow_up' && ncItems.length > 0;
  const isFollowUpRequired = assessment.sync_status !== 'draft' && activeNcs.length > 0;
  const parentId = assessment.parent_assessment_id ?? null;
  const followUpId = assessment.follow_up_assessment_id ?? assessment.follow_up_id ?? null;
  const canCreateFollowUp = (
    WRITE_ROLES.includes(user?.role) &&
    !assessment.has_follow_up &&
    assessment.assessment_type !== 'follow_up' &&
    assessment.sync_status !== 'draft' &&
    activeNcs.length > 0
  );
  const canNotifyNc = (
    WRITE_ROLES.includes(user?.role) &&
    assessment.assessment_type === 'follow_up' &&
    assessment.sync_status === 'synced' &&
    activeNcs.length > 0
  );
  const canPushToPpfrs = (
    [ROLE_SUPERVISOR, ROLE_FOCAL_OFFICER].includes(user?.role) &&
    assessment.assessment_type === 'follow_up' &&
    assessment.sync_status === 'synced' &&
    assessment.ppfrs_push_status !== 'success' &&
    activeNcs.length > 0
  );

  return (
    <div className="bg-white rounded-xl p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            onClick={() => navigate('/assessments')}
            aria-label="Back to assessments"
            className="shrink-0 flex items-center justify-center w-9 h-9 rounded-xl bg-gray-100 hover:bg-forest-2 text-gray-500 hover:text-white transition-all duration-200"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-ink truncate">
              {ASSESSMENT_TYPE_LABEL[assessment.assessment_type] ?? assessment.assessment_type}
            </h2>
            <p className="text-sm text-gray-400 mt-0.5">
              {assessment.reference_no && <span className="font-medium text-gray-500">Ref: {assessment.reference_no}</span>}
              {assessment.reference_no && ' · '}
              {fmtDateTime(assessment.assessed_at)}
            </p>
            {parentId && (
              <button
                onClick={() => navigate(`/assessments/${parentId}`)}
                className="flex items-center gap-1 text-xs text-forest-2 hover:underline mt-1"
              >
                <GitBranch className="w-3 h-3" />
                Follow-up for assessment {parentId.slice(0, 8)}…
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pl-12 sm:pl-0 sm:shrink-0 sm:pt-0.5 sm:flex-col sm:items-end">
          <Chip
            value={assessment.sync_status}
            colorMap={SYNC_STATUS_COLORS}
            label={assessment.sync_status === 'synced' ? 'Submitted' : undefined}
          />
          {isFollowUpRequired && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap"
              style={{ background: '#dc262618', color: '#dc2626' }}>
              NC – Follow-Up Required
            </span>
          )}
          {assessment.ppfrs_push_status && (
            <Chip
              value={assessment.ppfrs_push_status}
              colorMap={PPFRS_PUSH_STATUS_COLORS}
              label={PPFRS_PUSH_STATUS_LABEL[assessment.ppfrs_push_status]}
            />
          )}
        </div>
      </div>

      {(canDownloadNotice || canDownloadComplianceReport || canDownloadSuspensionReport) && (
        <div className="flex flex-wrap items-center gap-1.5 pl-0 sm:pl-8">
          {canDownloadNotice && (
            <Btn variant="outline" loading={downloadingNotice} onClick={onDownloadNotice}>
              <FileDown className="w-3.5 h-3.5 shrink-0" /> Download Notice
            </Btn>
          )}
          {canDownloadComplianceReport && (
            <Btn variant="outline" loading={downloadingComplianceReport} onClick={onDownloadComplianceReport}>
              <FileDown className="w-3.5 h-3.5 shrink-0" /> Compliance Report
            </Btn>
          )}
          {canDownloadSuspensionReport && (
            <Btn variant="outline" loading={downloadingSuspensionReport} onClick={onDownloadSuspensionReport}>
              <FileDown className="w-3.5 h-3.5 shrink-0" /> Suspension Report
            </Btn>
          )}
        </div>
      )}

      {assessment.sync_status === 'draft' && assessment.inspector_id === user?.id ? (
        <DraftActions assessment={assessment} submitting={submitting} onSubmit={onSubmit} />
      ) : (canCreateFollowUp || canNotifyNc || canPushToPpfrs || followUpId) && (
        <div className="flex flex-col gap-1.5 pl-8">
          {(canCreateFollowUp || canNotifyNc || canPushToPpfrs) && (
            <div className="flex items-center gap-3 flex-wrap">
              {canCreateFollowUp && (
                <Btn variant="outline" onClick={() => navigate(`/assessments/${assessment.id}/follow-up`)}>
                  <GitBranch className="w-3.5 h-3.5" /> Create Follow-Up
                </Btn>
              )}
              {canNotifyNc && (
                <Btn variant="outline" loading={notifying} onClick={onNotifyNc}>
                  <BellRing className="w-3.5 h-3.5" /> Notify NC
                </Btn>
              )}
              {canPushToPpfrs && (
                <Btn variant="outline" loading={pushingPpfrs} onClick={onPushToPpfrs}>
                  <UploadCloud className="w-3.5 h-3.5" />
                  {assessment.ppfrs_push_status === 'failed' ? 'Retry Push to PPFRS' : 'Push to PPFRS'}
                </Btn>
              )}
            </div>
          )}
          {followUpId && (
            <button
              onClick={() => navigate(`/assessments/${followUpId}`)}
              className="flex items-center gap-1 text-xs text-forest-2 hover:underline w-fit"
            >
              <GitBranch className="w-3 h-3" /> View follow-up assessment →
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default AssessmentDetailHeader;
