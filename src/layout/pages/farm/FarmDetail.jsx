import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { farmAction } from '../../../services/farmServices';
import { StateContext } from '../../../store';
import FarmProfileModal from './components/FarmProfileModal';
import { Sk } from './components/ui';
import FarmDetailHeader from './components/FarmDetailHeader';
import FarmDetailTabs from './components/FarmDetailTabs';
import FarmDetailMobileTabs from './components/FarmDetailMobileTabs';
import FarmDetailTabContent from './components/FarmDetailTabContent';
import { ROLE_ADMIN, FIELD_ROLES } from '../users/userConstants';
import { NC_STATUS_ACTIVE } from '../non-compliance/nonComplianceConstants';

const SKELETON_TAB_KEYS = ['sk-tab-1', 'sk-tab-2', 'sk-tab-3', 'sk-tab-4'];
const SKELETON_FIELD_KEYS = ['sk-field-1', 'sk-field-2', 'sk-field-3', 'sk-field-4', 'sk-field-5', 'sk-field-6'];

const FarmDetail = () => {
  const { farm_id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user } = useContext(StateContext);
  const isAdmin = user?.role === ROLE_ADMIN;
  const activeTab = searchParams.get('tab') ?? 'farm_info';
  const setActiveTab = (tab) => navigate({ search: `?tab=${tab}` }, { replace: true, state: location.state });

  const [farm, setFarm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const latestAssessment = (farm?.assessments ?? [])
    .slice()
    .sort((a, b) => new Date(b.assessed_at) - new Date(a.assessed_at))[0] ?? null;
  const latestIsNonCompliant = (latestAssessment?.non_compliances ?? [])
    .some(nc => nc.status === NC_STATUS_ACTIVE);

  // A farm with an unresolved Non-Compliant assessment must go through the
  // Follow-Up flow on that assessment rather than starting a fresh one.
  const canCreateAssessment = FIELD_ROLES.includes(user?.role) && !latestIsNonCompliant;

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setFarm(null);
    farmAction('GET', farm_id, null, null)
      .then(res => { if (!ignore) setFarm(res.data); })
      .catch(() => { })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [farm_id]);

  const handleProfileSaved = (updatedProfile) => {
    setFarm(f => ({ ...f, profile: updatedProfile }));
  };

  if (loading) return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <div className="max-w-[1100px] mx-auto space-y-4">
        <div className="bg-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sk className="w-5 h-5 rounded mt-0.5 shrink-0" />
            <div className="space-y-2"><Sk className="h-7 w-52" /><Sk className="h-4 w-64" /></div>
          </div>
          <div className="flex items-center gap-2">
            <Sk className="h-6 w-20 rounded-full" />
            <Sk className="h-7 w-16 rounded-lg" />
          </div>
        </div>
        <div className="bg-white rounded-xl p-5">
          <div className="flex gap-3">{SKELETON_TAB_KEYS.map(k => <Sk key={k} className="h-8 w-32 rounded-lg" />)}</div>
        </div>
        <div className="bg-white rounded-xl p-5 space-y-4">
          <Sk className="h-4 w-36" />
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
            {SKELETON_FIELD_KEYS.map(k => (
              <div key={k} className="space-y-1.5"><Sk className="h-3 w-20" /><Sk className="h-4 w-28" /></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  if (!farm) return (
    <div className="flex-1 flex items-center justify-center bg-sage">
      <p className="text-gray-400 text-sm">Farm not found</p>
    </div>
  );

  return (
    <div className="flex-1 min-h-full bg-sage p-4 pb-20 sm:pb-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1100px] mx-auto space-y-4"
      >
        <FarmDetailHeader farm={farm} isAdmin={isAdmin} canCreateAssessment={canCreateAssessment} />
        <FarmDetailTabs activeTab={activeTab} onTabChange={setActiveTab} />
        <FarmDetailTabContent
          farm={farm}
          activeTab={activeTab}
          isAdmin={isAdmin}
          onOpenProfileModal={() => setProfileModalOpen(true)}
        />
      </motion.div>

      <FarmDetailMobileTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {!isAdmin && (
        <FarmProfileModal
          open={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          farmId={farm_id}
          existingProfile={farm.profile ?? null}
          onSaved={handleProfileSaved}
        />
      )}
    </div>
  );
};

export default FarmDetail;
