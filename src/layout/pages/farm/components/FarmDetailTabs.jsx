import { DetailTabBar } from '../../../../components/DetailTabBar';
import { FARM_DETAIL_TABS } from './farmDetailTabsConfig';

const FarmDetailTabs = ({ activeTab, onTabChange }) => (
  <DetailTabBar tabs={FARM_DETAIL_TABS} activeTab={activeTab} onTabChange={onTabChange} />
);

export default FarmDetailTabs;
