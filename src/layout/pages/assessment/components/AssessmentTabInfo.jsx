import { Card } from './AssessmentDetailParts';
import { DisplayField as Field } from './ui';
import { ASSESSMENT_TYPE_LABEL } from '../assessmentConstants';
import { fmtDateTime } from '../assessmentUtils';

const AssessmentTabInfo = ({ assessment }) => (
  <Card title="Assessment Info">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
      {assessment.assessment_type && (
        <Field label="Assessment Type" value={ASSESSMENT_TYPE_LABEL[assessment.assessment_type] ?? assessment.assessment_type} />
      )}
      {assessment.inspector_name && <Field label="Inspector Name" value={assessment.inspector_name} />}
      {assessment.inspector_office && <Field label="Inspector Office" value={assessment.inspector_office} />}
      {assessment.checklist_version && <Field label="Checklist Version" value={assessment.checklist_version} />}
      {assessment.assessed_at && <Field label="Assessed On" value={fmtDateTime(assessment.assessed_at)} />}
      {assessment.animals_present != null && <Field label="Animals Present" value={assessment.animals_present} />}
      {assessment.gps_latitude && (
        <Field label="GPS" value={`${assessment.gps_latitude}, ${assessment.gps_longitude}`} />
      )}
    </div>
  </Card>
);

export default AssessmentTabInfo;
