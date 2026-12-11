import { DetailTabBar } from '../../../../components/DetailTabBar';
import { buildAssessmentDetailTabs } from './assessmentDetailTabsConfig';

const AssessmentDetailTabs = ({ ncCount, activeNcCount, assessmentType, activeTab, onTabChange }) => (
  <DetailTabBar
    tabs={buildAssessmentDetailTabs(ncCount, activeNcCount, assessmentType)}
    activeTab={activeTab}
    onTabChange={onTabChange}
    dangerKey="non_compliances"
  />
);

export default AssessmentDetailTabs;
