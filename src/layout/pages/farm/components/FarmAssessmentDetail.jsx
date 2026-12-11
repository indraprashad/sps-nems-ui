import { useState } from 'react';
import AssessmentTabScoring from '../../assessment/components/AssessmentTabScoring';
import AssessmentTabChecklist from '../../assessment/components/AssessmentTabChecklist';
import AssessmentTabNonCompliances from '../../assessment/components/AssessmentTabNonCompliances';
import { NC_STATUS_ACTIVE } from '../../non-compliance/nonComplianceConstants';

const FarmAssessmentDetail = ({ assessment }) => {
  const [openDomain, setOpenDomain] = useState(null);

  const responsesByDomain = (assessment.responses ?? []).reduce((acc, r) => {
    acc[r.domain] ??= [];
    acc[r.domain].push(r);
    return acc;
  }, {});
  const responseByItemId = Object.fromEntries(
    (assessment.responses ?? []).map(r => [r.checklist_item_id, r])
  );
  const evidenceByItem = (assessment.responses ?? []).reduce((acc, r) => {
    if (r.evidence?.length) acc[r.checklist_item_id] = r.evidence;
    return acc;
  }, {});

  const ncItems = assessment.non_compliances ?? [];
  const activeNcs = ncItems.filter(nc => nc.status === NC_STATUS_ACTIVE);
  const closedNcs = ncItems.filter(nc => nc.status !== NC_STATUS_ACTIVE);

  return (
    <div className="space-y-3 pt-1">
      <AssessmentTabScoring assessment={assessment} />
      <AssessmentTabChecklist
        responsesByDomain={responsesByDomain}
        evidenceByItem={evidenceByItem}
        openDomain={openDomain}
        onToggleDomain={d => setOpenDomain(prev => (prev === d ? null : d))}
        overallObservation={assessment.overall_observation}
      />
      <AssessmentTabNonCompliances
        activeNcs={activeNcs}
        closedNcs={closedNcs}
        ncItems={ncItems}
        responseByItemId={responseByItemId}
      />
    </div>
  );
};

export default FarmAssessmentDetail;
