import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ASSESSMENT_TYPE_LABEL } from '../assessmentConstants';
import { fmtDateTime } from '../assessmentUtils';

const FollowUpHeader = ({ parentLoading, parent, assessmentId }) => {
  const navigate = useNavigate();

  let subtitle = null;
  if (parentLoading) {
    subtitle = <p className="text-sm text-gray-400 mt-0.5">Loading parent assessment…</p>;
  } else if (parent) {
    subtitle = (
      <p className="text-sm text-gray-400 mt-0.5">
        Follow-up for
        {' '}
        <span className="font-semibold text-ink">
          {ASSESSMENT_TYPE_LABEL[parent.assessment_type] ?? parent.assessment_type}
        </span>
        {parent.farm?.profile?.owner_name && <> — {parent.farm.profile.owner_name}</>}
        &nbsp;·&nbsp;{fmtDateTime(parent.assessed_at)}
      </p>
    );
  }

  return (
    <div className="bg-white rounded-xl p-5 flex items-start gap-3">
      <button
        onClick={() => navigate(`/assessments/${assessmentId}`)}
        className="shrink-0 flex items-center justify-center w-9 h-9 rounded-xl bg-gray-100 hover:bg-forest-2 text-gray-500 hover:text-white transition-all duration-200 mt-0.5"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <div className="min-w-0">
        <h2 className="text-2xl font-bold text-ink">Create Follow-Up</h2>
        {subtitle}
      </div>
    </div>
  );
};

export default FollowUpHeader;
