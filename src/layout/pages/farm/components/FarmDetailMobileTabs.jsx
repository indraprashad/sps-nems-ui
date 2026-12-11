import { DetailMobileTabBar } from '../../../../components/DetailTabBar';
import { FARM_DETAIL_TABS } from './farmDetailTabsConfig';

const FarmDetailMobileTabs = ({ activeTab, onTabChange }) => (
  <DetailMobileTabBar tabs={FARM_DETAIL_TABS} activeTab={activeTab} onTabChange={onTabChange} />
);

export default FarmDetailMobileTabs;
