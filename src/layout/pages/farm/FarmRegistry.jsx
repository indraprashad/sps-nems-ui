import { useState, useEffect, useCallback, useContext } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { CircleX, Clock, CheckCircle2, Ban, Plus } from 'lucide-react';
import { farmList } from '../../../services/farmServices';
import { StateContext } from '../../../store';
import FarmFilters from './components/FarmFilters';
import FarmTable from './components/FarmTable';
import { Btn } from './components/ui';
import { DEFAULT_PAGE_LIMIT } from './farmConstants';
import { FIELD_ROLES } from '../users/userConstants';

const NC_TABS = [
  { key: 'not_assessed', label: 'Not Assessed', icon: CircleX, param: 'assessment_year_status', activeClass: 'bg-red-50 text-red-700 shadow-sm border border-red-100', mobileClass: 'text-red-700' },
  { key: 'routine', label: 'Routine', icon: Clock, param: 'assessment_year_status', activeClass: 'bg-amber-50 text-amber-700 shadow-sm border border-amber-100', mobileClass: 'text-amber-700' },
  { key: 'assessed', label: 'Assessed', icon: CheckCircle2, param: 'assessment_year_status', activeClass: 'bg-green-50 text-green-700 shadow-sm border border-green-100', mobileClass: 'text-green-700' },
  // Farm Suspension: PPS owns the registered/deregistered transition — this
  // is just the existing registration_status filter surfaced as a quick tab
  // (same param FarmFilters' dropdown already uses), not a new backend concept.
  { key: 'deregistered', label: 'Deactivated Farms', icon: Ban, param: 'registration_status', activeClass: 'bg-slate-100 text-slate-700 shadow-sm border border-slate-200', mobileClass: 'text-slate-700' },
];

const FarmRegistry = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useContext(StateContext);
  const [farms, setFarms] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const page = Number(searchParams.get('page') ?? '1');
  const limit = Number(searchParams.get('limit') ?? String(DEFAULT_PAGE_LIMIT));
  const searchTerm = searchParams.get('search') ?? '';
  const filterType = searchParams.get('farm_type') ?? '';
  const registrationStatus = searchParams.get('registration_status') ?? '';
  // Land on "Not Assessed" by default rather than an unfiltered list — the
  // Suspension tab takes precedence if that's what's in the URL.
  const assessmentYearStatus = searchParams.get('assessment_year_status') ?? (registrationStatus ? '' : 'not_assessed');
  const dzongkhagId = searchParams.get('dzongkhag_id') ?? '';
  const gewogId = searchParams.get('gewog_id') ?? '';
  const employeeId = searchParams.get('employee_id') ?? '';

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

  // "Deregistered" is also the Deactivated Farms tab's own value — keep them
  // mutually exclusive with the assessment-year tabs the same way clicking
  // the tab itself does (see toggleTab below), so picking it from this
  // dropdown doesn't leave an assessment-year tab looking active alongside it.
  const handleRegistrationStatusChange = useCallback((value) => {
    setParam({
      registration_status: value,
      assessment_year_status: value === 'deregistered' ? '' : assessmentYearStatus,
      page: '',
    });
  }, [assessmentYearStatus, setParam]);

  const isTabActive = useCallback(
    tab => (tab.param === 'assessment_year_status' ? assessmentYearStatus : registrationStatus) === tab.key,
    [assessmentYearStatus, registrationStatus]
  );

  const toggleTab = useCallback(tab => {
    // One tab is always selected (defaults to Not Assessed) — clicking the
    // already-active one is a no-op rather than clearing back to "all farms".
    if (isTabActive(tab)) return;
    if (tab.param === 'assessment_year_status') {
      setParam({
        assessment_year_status: tab.key,
        // Clear only the Suspension tab's own value — an independently chosen
        // registered/non_registered dropdown filter is untouched.
        registration_status: registrationStatus === 'deregistered' ? '' : registrationStatus,
        page: '',
      });
    } else {
      setParam({
        registration_status: tab.key,
        assessment_year_status: '',
        page: '',
      });
    }
  }, [isTabActive, registrationStatus, setParam]);

  const fetchFarms = useCallback(async (ignoreRef) => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (searchTerm) {
        if (/^\d+$/.test(searchTerm)) params.farmer_cid = searchTerm;
        else params.search = searchTerm;
      }
      if (filterType) params.farm_type = filterType;
      if (registrationStatus) params.registration_status = registrationStatus;
      if (assessmentYearStatus) params.assessment_year_status = assessmentYearStatus;
      if (dzongkhagId) params.dzongkhag_id = dzongkhagId;
      if (gewogId) params.gewog_id = gewogId;
      if (employeeId) params.employee_id = employeeId;
      // is_active isn't live on the backend yet — harmless to send early since
      // FastAPI ignores undeclared query params. The moment it ships, the
      // backend starts doing this filtering itself and paginating correctly;
      // the client-side filter below just becomes a redundant no-op at that
      // point, so nothing else here needs to change when it lands.
      params.is_active = registrationStatus !== 'deregistered';
      const res = await farmList('GET', params);
      if (ignoreRef?.current) return;
      const items = res.data?.items ?? [];
      // The list API only filters on a single registration_status value, so it
      // can't express "registered + non_registered, but not deregistered" in
      // one call. Deactivated farms get their own explicit Suspension tab —
      // everywhere else, strip them out client-side so they never show mixed
      // in with active farms (total/pagination stay backend-driven, so a page
      // can occasionally render fewer rows than the limit until the backend
      // gains a proper exclude filter).
      const visibleItems = registrationStatus === 'deregistered'
        ? items
        : items.filter(f => (f.profile?.registration_status ?? f.registration_status) !== 'deregistered');
      setFarms(visibleItems);
      setTotal(res.data?.total ?? 0);
    } catch {
        // ApiUtils already showed the error.
    } finally {
      if (!ignoreRef?.current) setLoading(false);
    }
  }, [page, limit, searchTerm, filterType, registrationStatus, assessmentYearStatus, dzongkhagId, gewogId, employeeId]);

  useEffect(() => {
    const ignoreRef = { current: false };
    fetchFarms(ignoreRef);
    return () => { ignoreRef.current = true; };
  }, [fetchFarms]);

  return (
    <div className="flex-1 min-h-full bg-sage p-4 pb-20 sm:pb-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1400px] mx-auto space-y-4"
      >
        <div className="bg-white rounded-xl p-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold text-ink">Farm Registry</h2>
            <p className="text-sm text-gray-400 mt-0.5 hidden sm:block">Browse and manage registered farms</p>
          </div>
          {FIELD_ROLES.includes(user?.role) && (
            <div className="flex shrink-0 items-center">
              <Btn onClick={() => navigate('/assessments/new', { state: { non_registered: true } })}>
                <Plus className="w-4 h-4" /><span className="hidden sm:inline">Non-registered farm</span>
              </Btn>
            </div>
          )}
        </div>

        <div className="hidden sm:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex gap-1 p-2 bg-gray-50/80">
            {NC_TABS.map(tab => (
              <motion.button
                key={tab.key}
                onClick={() => toggleTab(tab)}
                whileTap={{ scale: 0.97 }}
                className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200 ${isTabActive(tab)
                    ? tab.activeClass
                    : 'text-gray-400 hover:text-gray-600 hover:bg-white/60'
                  }`}
              >
                {tab.label}
              </motion.button>
            ))}
          </div>
        </div>

        <FarmFilters
          searchTerm={searchTerm}
          registrationStatus={registrationStatus}
          dzongkhagId={dzongkhagId}
          gewogId={gewogId}
          employeeId={employeeId}
          onSearchChange={v => setFilter('search', v)}
          onRegistrationStatusChange={handleRegistrationStatusChange}
          onDzongkhagChange={v => setParam({ dzongkhag_id: v, gewog_id: '', page: '' })}
          onGewogChange={v => setFilter('gewog_id', v)}
          onEmployeeIdChange={v => setFilter('employee_id', v)}
        />

        <FarmTable
          farms={farms}
          page={page}
          total={total}
          limit={limit}
          loading={loading}
          onView={f => navigate(`/farm-registry/${f.id}`, { state: { from_farm_type: f.farm_type } })}
          onPageChange={p => setParam({ page: p === 1 ? '' : p })}
          onLimitChange={val => setParam({ limit: val === DEFAULT_PAGE_LIMIT ? '' : val, page: '' })}
        />
      </motion.div>

      <div
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 flex bg-white border-t border-gray-200 shadow-lg"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {NC_TABS.map(tab => {
          const Icon = tab.icon;
          const active = isTabActive(tab);
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => toggleTab(tab)}
              className={`flex-1 flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-semibold transition-colors ${active ? tab.mobileClass : 'text-gray-400'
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

export default FarmRegistry;
