import { DetailMobileTabBar } from '../../../../components/DetailTabBar';
import { buildAssessmentDetailTabs } from './assessmentDetailTabsConfig';

const AssessmentDetailMobileTabs = ({ ncCount, activeNcCount, assessmentType, activeTab, onTabChange }) => (
  <DetailMobileTabBar
    tabs={buildAssessmentDetailTabs(ncCount, activeNcCount, assessmentType)}
    activeTab={activeTab}
    onTabChange={onTabChange}
    dangerKey="non_compliances"
  />
);

export default AssessmentDetailMobileTabs;
