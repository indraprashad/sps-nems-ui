import AssessmentSummaryCard from './AssessmentSummaryCard';

const AssessmentTabPastRecords = ({ pastAssessments = [] }) => {
  const sortedPast = [...pastAssessments].sort(
    (a, b) => new Date(b.assessed_at) - new Date(a.assessed_at)
  );

  return (
    <div className="bg-white rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
        <h3 className="text-sm font-bold text-ink uppercase tracking-wide">Past Assessment Records</h3>
      </div>
      {sortedPast.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-8">No other assessments recorded for this farm</p>
      ) : (
        <div className="space-y-3">
          {sortedPast.map(a => (
            <AssessmentSummaryCard key={a.id} assessment={a} />
          ))}
        </div>
      )}
    </div>
  );
};

export default AssessmentTabPastRecords;
