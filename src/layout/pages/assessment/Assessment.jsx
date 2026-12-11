import { useState, useEffect, useCallback, useContext, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { FileEdit, CheckCircle2 } from 'lucide-react';
import { assessmentListGroupedByFarm } from '../../../services/assessmentServices';
import { getPendingActions } from '../../../utils/offlineDb';
import { StateContext } from '../../../store';
import AssessmentFilters from './components/AssessmentFilters';
import AssessmentTable from './components/AssessmentTable';
import { DEFAULT_PAGE_LIMIT } from './assessmentConstants';
import { ROLE_ADMIN } from '../users/userConstants';

const DRAFT_TAB = { key: 'draft', label: 'Draft', icon: FileEdit };
const SYNCED_TAB = { key: 'synced', label: 'Submitted', icon: CheckCircle2 };

const TAB_ACTIVE_TEXT = {
  draft: 'text-red-700',
  synced: 'text-green-700',
};

const TAB_ACTIVE_BG = {
  draft: 'bg-red-50 text-red-700 shadow-sm border border-red-100',
  synced: 'bg-green-50 text-green-700 shadow-sm border border-green-100',
};
const DEFAULT_TAB_ACTIVE_BG = 'bg-white text-forest-2 shadow-sm border border-gray-100';

const Assessment = () => {
  const navigate = useNavigate();
  const { commonUpdate, user } = useContext(StateContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const [farms, setFarms] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pendingDraftIds, setPendingDraftIds] = useState(new Set());
  const [reloadKey, setReloadKey] = useState(0);

  const page = Number(searchParams.get('page') ?? '1');
  const limit = Number(searchParams.get('limit') ?? String(DEFAULT_PAGE_LIMIT));
  const searchTerm = searchParams.get('search') ?? '';
  const filterType = searchParams.get('assessment_type') ?? '';
  const employeeId = searchParams.get('employee_id') ?? '';
  const isMyAssessments = searchParams.get('inspector_id') === 'me';
  const inspectorId = isMyAssessments ? user?.id : '';
  const dzongkhagId = searchParams.get('dzongkhag_id') ?? '';
  const gewogId = searchParams.get('gewog_id') ?? '';
  const villageId = searchParams.get('village_id') ?? '';
  const isAdmin = user?.role === ROLE_ADMIN;

  // On the general Assessments page, drafts are only browsable by admins.
  // On "My Assessments", everyone gets their own drafts back as usual.
  const TABS = useMemo(() => {
    if (isMyAssessments || isAdmin) return [DRAFT_TAB, SYNCED_TAB];
    return [SYNCED_TAB];
  }, [isMyAssessments, isAdmin]);

  const rawTab = searchParams.get('tab');
  const activeTab = TABS.some(t => t.key === rawTab) ? rawTab : TABS[0].key;

  const setParam = useCallback((updates) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') next.set(k, String(v));
        else next.delete(k);
      });
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const setFilter = useCallback((key, value) => setParam({ [key]: value, page: '' }), [setParam]);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    (async () => {
      try {
        const params = { page, limit, sync_status: activeTab };
        if (searchTerm) {
          if (/^\d+$/.test(searchTerm)) params.farmer_cid = searchTerm;
          else params.owner_name = searchTerm;
        }
        if (filterType) params.assessment_type = filterType;
        if (employeeId) params.employee_id = employeeId;
        if (inspectorId) params.inspector_id = inspectorId;
        if (dzongkhagId) params.dzongkhag_id = dzongkhagId;
        if (gewogId) params.gewog_id = gewogId;
        if (villageId) params.village_id = villageId;
        const [res, pending] = await Promise.all([
          assessmentListGroupedByFarm(params),
          getPendingActions(),
        ]);
        if (ignore) return;
        setFarms(res.data?.items ?? []);
        setTotal(res.data?.total ?? 0);
        setPendingDraftIds(new Set(
          pending.filter(a => a.compound === 'draft-submit').map(a => a.draftId)
        ));
      } catch { /* ApiUtils already showed the error. */ } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => { ignore = true; };
  }, [page, limit, activeTab, searchTerm, filterType, employeeId, inspectorId, dzongkhagId, gewogId, villageId, commonUpdate?.change, reloadKey]);

  return (
    <div className="flex-1 min-h-full bg-sage p-4 pb-20 sm:pb-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1400px] mx-auto space-y-4"
      >
        <div className="bg-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink">{isMyAssessments ? 'My Assessments' : 'Assessments'}</h2>
            <p className="text-sm text-gray-400 mt-0.5">
              {isMyAssessments ? 'View assessments you have conducted' : 'View and manage farm assessments'}
            </p>
          </div>
        </div>

        <div className="hidden sm:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex gap-1 p-2 bg-gray-50/80">
            {TABS.map(tab => {
              const activeClass = TAB_ACTIVE_BG[tab.key] ?? DEFAULT_TAB_ACTIVE_BG;
              return (
                <motion.button
                  key={tab.key}
                  onClick={() => setParam({ tab: tab.key, page: '' })}
                  whileTap={{ scale: 0.97 }}
                  className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200 ${activeTab === tab.key ? activeClass : 'text-gray-400 hover:text-gray-600 hover:bg-white/60'
                    }`}
                >
                  {tab.label}
                </motion.button>
              );
            })}
          </div>
        </div>

        <AssessmentFilters
          searchTerm={searchTerm}
          filterType={filterType}
          employeeId={employeeId}
          dzongkhagId={dzongkhagId}
          gewogId={gewogId}
          villageId={villageId}
          onSearchChange={v => setFilter('search', v)}
          onTypeChange={v => setFilter('assessment_type', v)}
          onEmployeeIdChange={v => setFilter('employee_id', v)}
          onDzongkhagChange={v => setParam({ dzongkhag_id: v, gewog_id: '', village_id: '', page: '' })}
          onGewogChange={v => setParam({ gewog_id: v, village_id: '', page: '' })}
          onVillageChange={v => setFilter('village_id', v)}
        />

        <AssessmentTable
          farms={farms}
          page={page}
          total={total}
          limit={limit}
          loading={loading}
          pendingDraftIds={pendingDraftIds}
          canDeleteDraft={a => a.sync_status === 'draft' && (isAdmin || a.inspector_id === user?.id)}
          onDraftDeleted={() => setReloadKey(k => k + 1)}
          onView={a => navigate(`/assessments/${a.id}`)}
          onEdit={a => navigate('/assessments/new', { state: { draft: a } })}
          onPageChange={p => setParam({ page: p === 1 ? '' : p })}
          onLimitChange={val => setParam({ limit: val === DEFAULT_PAGE_LIMIT ? '' : val, page: '' })}
        />
      </motion.div>

      <div
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 flex bg-white border-t border-gray-200 shadow-lg"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setParam({ tab: tab.key, page: '' })}
              className={`flex-1 flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-semibold transition-colors ${active ? TAB_ACTIVE_TEXT[tab.key] : 'text-gray-400'
                }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default Assessment;
