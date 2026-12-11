import { useState, useEffect, useContext, useCallback } from 'react';
import { ChevronDown, AlertTriangle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getChecklist, setChecklistItemCritical } from '../../../../services/assessmentServices';
import { DispatchContext } from '../../../../store';
import { SNACKBAR_OPEN } from '../../../../reducers';
import { CHECKLIST_VERSION } from '../../assessment/assessmentConstants';

const Toggle = ({ checked, onChange, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => !disabled && onChange(!checked)}
    disabled={disabled}
    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-40 ${checked ? 'bg-red-500' : 'bg-gray-200'
      }`}
  >
    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
  </button>
);

const toggleItemCritical = (domains, itemId, isCritical) => domains.map(d => ({
  ...d,
  items: d.items.map(i => i.item_id === itemId ? { ...i, is_critical: isCritical } : i),
}));

const DomainSection = ({ domain, onToggle, togglingId }) => {
  const [open, setOpen] = useState(false);
  const criticalCount = domain.items.filter(i => i.is_critical).length;

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-semibold text-ink">
            {domain.label ?? domain.domain.replace(/_/g, ' ')}
          </span>
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 shrink-0">
            {domain.items.length} items
          </span>
          {criticalCount > 0 && (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-500 shrink-0 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />{criticalCount} critical
            </span>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-gray-100 divide-y divide-gray-50">
              {domain.items.map(item => (
                <div key={item.item_id} className="flex items-start gap-3 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-ink">{item.question_text}</p>
                    {item.helper_text && <p className="text-xs text-gray-400 mt-0.5">{item.helper_text}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pt-0.5">
                    {item.is_critical && (
                      <span className="text-xs bg-red-50 text-red-500 px-2 py-0.5 rounded-full font-medium">Critical</span>
                    )}
                    <Toggle
                      checked={!!item.is_critical}
                      disabled={togglingId === item.item_id}
                      onChange={val => onToggle(item.item_id, val)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const CriticalItems = () => {
  const dispatch = useContext(DispatchContext);
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  const notify = (message, severity = 'success') =>
    dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity, message } });

  const fetchChecklist = useCallback(async (ignoreRef) => {
    setLoading(true);
    try {
      const res = await getChecklist({ version: CHECKLIST_VERSION });
      if (!ignoreRef?.current) setDomains(res.data?.domains ?? []);
    } catch { /* ApiUtils already showed the error. */ } finally { if (!ignoreRef?.current) setLoading(false); }
  }, []);

  useEffect(() => {
    const ignoreRef = { current: false };
    fetchChecklist(ignoreRef);
    return () => { ignoreRef.current = true; };
  }, [fetchChecklist]);

  const handleToggle = async (itemId, isCritical) => {
    setTogglingId(itemId);
    setDomains(prev => toggleItemCritical(prev, itemId, isCritical));
    try {
      await setChecklistItemCritical(itemId, isCritical, CHECKLIST_VERSION);
      notify(isCritical ? 'Item flagged as critical' : 'Critical flag removed');
    } catch {
      setDomains(prev => toggleItemCritical(prev, itemId, !isCritical));
    } finally {
      setTogglingId(null);
    }
  };

  const totalCritical = domains.reduce((s, d) => s + d.items.filter(i => i.is_critical).length, 0);

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => `sk-${i}`).map(k => (
          <div key={k} className="h-14 bg-white rounded-xl animate-pulse border border-gray-100" />
        ))}
      </div>
    );
  }

  if (domains.length === 0) {
    return <p className="text-center py-14 text-gray-400 text-sm">No checklist items found</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-gray-400">
          Toggle the red switch to mark an item as a <strong>critical override</strong> — low scores on critical items automatically raise the risk rating.
        </p>
        {totalCritical > 0 && (
          <span className="text-xs font-semibold text-red-500 bg-red-50 px-2.5 py-1 rounded-full shrink-0 ml-3">
            {totalCritical} critical
          </span>
        )}
      </div>
      {domains.map(d => (
        <DomainSection key={d.domain} domain={d} onToggle={handleToggle} togglingId={togglingId} />
      ))}
    </div>
  );
};

export default CriticalItems;
