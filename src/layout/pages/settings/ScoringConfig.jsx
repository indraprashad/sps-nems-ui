import { useState, useEffect, useContext, useCallback, useRef } from 'react';
import { motion } from 'motion/react';
import { SlidersHorizontal, AlertTriangle } from 'lucide-react';
import { DispatchContext } from '../../../store';
import { SNACKBAR_OPEN } from '../../../reducers';
import { useRequireRole } from '../../../hooks/useRequireRole';
import { getScoringConfig, updateScoringConfig } from '../../../services/assessmentServices';
import { BAND_ORDER, BAND_META, DEFAULT_BANDS } from './scoringConfigConstants';
import ScoringBands from './components/ScoringBands';
import CriticalItems from './components/CriticalItems';
import ScoringConfigHeader from './components/ScoringConfigHeader';
import ScoringConfigTabs from './components/ScoringConfigTabs';
import ScoringConfigMobileTabs from './components/ScoringConfigMobileTabs';
import { ROLE_ADMIN } from '../users/userConstants';

const TABS = [
  {
    id: 'bands',
    label: 'Performance Bands',
    icon: SlidersHorizontal,
    hint: 'Changes are versioned and will only apply to future assessments — already-scored assessments are not affected.',
  },
  {
    id: 'critical',
    label: 'Critical Items',
    icon: AlertTriangle,
    hint: 'Low scores on critical items automatically elevate the risk rating, regardless of overall performance.',
  },
];

const ScoringConfig = () => {
  useRequireRole({ allow: [ROLE_ADMIN] });
  const dispatch = useContext(DispatchContext);
  const [activeTab, setActiveTab] = useState(() => sessionStorage.getItem('scoringConfigTab') || 'bands');

  const handleTabChange = (id) => {
    setActiveTab(id);
    sessionStorage.setItem('scoringConfigTab', id);
  };
  const [bands, setBands] = useState(DEFAULT_BANDS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const savedBandsRef = useRef(DEFAULT_BANDS);

  const notify = (msg, severity = 'success') =>
    dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity, message: msg } });

  const applyItems = useCallback((items) => {
    const sorted = BAND_ORDER.map(b => {
      const found = items.find(i => i.band === b);
      if (!found) return DEFAULT_BANDS.find(d => d.band === b);
      return { band: found.band, min_score: Number(found.min_score), max_score: Number(found.max_score), ui_color_hex: found.ui_color_hex || BAND_META[found.band]?.defaultColor || '#6b7280' };
    });
    setBands(sorted);
    savedBandsRef.current = sorted;
    setIsDirty(false);
  }, []);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    getScoringConfig()
      .then(res => { if (!ignore && (res.data ?? []).length > 0) applyItems(res.data); })
      .catch(() => { })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [applyItems]);

  const handleBandsChange = useCallback((updater) => {
    setBands(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setIsDirty(JSON.stringify(next) !== JSON.stringify(savedBandsRef.current));
      return next;
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await updateScoringConfig({ bands });
      if ((res.data ?? []).length > 0) applyItems(res.data);
      else { savedBandsRef.current = bands; setIsDirty(false); }
      notify('Scoring configuration updated');
    } catch { /* ApiUtils already showed the error. */ } finally { setSaving(false); }
  };

  useEffect(() => {
    if (!isDirty) return;
    const handler = e => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  return (
    <div className="flex-1 min-h-full bg-sage p-4 pb-20 sm:pb-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1400px] mx-auto space-y-4"
      >
        <ScoringConfigHeader
          showSave={activeTab === 'bands' && isDirty}
          saving={saving}
          loading={loading}
          onSave={handleSave}
        />

        <ScoringConfigTabs tabs={TABS} activeTab={activeTab} onTabChange={handleTabChange} />

        <div className="bg-white rounded-xl p-5">
          {activeTab === 'bands' && (
            <ScoringBands bands={bands} loading={loading} onChange={handleBandsChange} />
          )}
          {activeTab === 'critical' && (
            <CriticalItems />
          )}
        </div>
      </motion.div>

      <ScoringConfigMobileTabs tabs={TABS} activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  );
};

export default ScoringConfig;
