import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ClipboardCheck, PlusCircle, FolderCog } from 'lucide-react';
import { Sel, Btn, StatusPill } from '../../../components/ui';
import { ResponsiveTable } from '../../../components/ResponsiveTable';
import ConfirmDialog from '../../../common/ConfirmDialog/ConfirmDialog';
import { useRequireRole } from '../../../hooks/useRequireRole';
import { getChecklist, setChecklistItemCritical, deleteChecklistItem } from '../../../services/assessmentServices';
import { CHECKLIST_VERSION, DOMAIN_LABELS } from '../assessment/assessmentConstants';
import { FARM_TYPES, FARM_TYPE_LABEL } from '../farm/farmConstants';
import { ROLE_ADMIN } from '../users/userConstants';
import { DEFAULT_PAGE_LIMIT, PAGE_LIMIT_OPTIONS } from '../../../constants/pagination';
import { APPLICABLE_TO_LABEL } from './checklistConstants';
import DomainManagerModal from './components/DomainManagerModal';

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

const COLUMNS = [
  { header: '#' },
  { header: 'Item ID' },
  { header: 'Domain' },
  { header: 'Question' },
  { header: 'Applicable To', className: 'hidden lg:table-cell' },
  { header: 'Critical' },
  { header: 'Action' },
];

const toggleItemCritical = (domains, itemId, isCritical) => domains.map(d => ({
  ...d,
  items: d.items.map(i => i.item_id === itemId ? { ...i, is_critical: isCritical } : i),
}));

const removeItemFromDomains = (domains, itemId) => domains.map(d => ({
  ...d,
  items: d.items.filter(i => i.item_id !== itemId),
}));

const ChecklistManagement = () => {
  useRequireRole({ allow: [ROLE_ADMIN] });
  const navigate = useNavigate();

  const [domains, setDomains] = useState([]);
  const [farmType, setFarmType] = useState('');
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_LIMIT);
  const [domainManagerOpen, setDomainManagerOpen] = useState(false);

  const fetchChecklist = useCallback(async (ignoreRef) => {
    setLoading(true);
    try {
      const params = { version: CHECKLIST_VERSION };
      if (farmType) params.farm_type = farmType;
      const res = await getChecklist(params);
      if (!ignoreRef?.current) setDomains(res.data?.domains ?? []);
    } catch { /* ApiUtils already showed the error. */ } finally { if (!ignoreRef?.current) setLoading(false); }
  }, [farmType]);

  useEffect(() => {
    const ignoreRef = { current: false };
    fetchChecklist(ignoreRef);
    return () => { ignoreRef.current = true; };
  }, [fetchChecklist]);

  // GET /assessments/checklist has no page/limit params — it always returns the
  // full set grouped by domain, so pagination here is applied client-side over
  // the flattened item list.
  const allItems = useMemo(() => domains.flatMap(d =>
    d.items.map(i => ({ ...i, domain_label: d.domain_label }))
  ), [domains]);

  useEffect(() => { setPage(1); }, [farmType]);

  const total = allItems.length;
  const items = allItems.slice((page - 1) * limit, page * limit);

  const handleToggleCritical = async (itemId, isCritical) => {
    setTogglingId(itemId);
    setDomains(prev => toggleItemCritical(prev, itemId, isCritical));
    try {
      await setChecklistItemCritical(itemId, isCritical, CHECKLIST_VERSION);
    } catch {
      setDomains(prev => toggleItemCritical(prev, itemId, !isCritical));
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    const item = pendingDelete;
    setDeletingId(item.item_id);
    try {
      await deleteChecklistItem(item.item_id, CHECKLIST_VERSION);
      setDomains(prev => removeItemFromDomains(prev, item.item_id));
    } catch {
      // Most commonly a 409 (item is referenced by existing assessment data) —
      // the global error interceptor already surfaces the backend's message.
    } finally {
      setDeletingId(null);
      setPendingDelete(null);
    }
  };

  return (
    <div className="flex-1 min-h-full bg-sage p-4 pb-20 sm:pb-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1400px] mx-auto space-y-4"
      >
        <div className="bg-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-2/10">
              <ClipboardCheck className="w-5 h-5 text-forest-2" />
            </div>
            <div className="min-w-0">
              <h2 className="text-2xl font-bold text-ink">Checklist</h2>
              <p className="text-sm text-gray-400 mt-0.5">{total} item{total === 1 ? '' : 's'} · version {CHECKLIST_VERSION}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Sel value={farmType} onChange={setFarmType} className="w-full sm:w-44">
              <option value="">All Farm Types</option>
              {FARM_TYPES.map(t => <option key={t.value} value={t.value}>{FARM_TYPE_LABEL[t.value] ?? t.label}</option>)}
            </Sel>
            <Btn variant="outline" onClick={() => setDomainManagerOpen(true)}>
              <FolderCog className="w-4 h-4" /> Manage Domains
            </Btn>
            <Btn onClick={() => navigate('/checklist/new')}>
              <PlusCircle className="w-4 h-4" /> Add Item
            </Btn>
          </div>
        </div>

        <ResponsiveTable
          columns={COLUMNS}
          rows={items}
          rowKey={i => i.item_id}
          loading={loading}
          emptyLabel="No checklist items found"
          page={page} total={total} limit={limit}
          onPageChange={setPage} onLimitChange={val => { setLimit(val); setPage(1); }} limitOptions={PAGE_LIMIT_OPTIONS}
          renderMobileCard={i => (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-gray-400">{i.item_id}</p>
                  <p className="text-sm text-ink mt-0.5">{i.question_text}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{i.domain_label ?? DOMAIN_LABELS[i.domain] ?? i.domain}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <StatusPill label={APPLICABLE_TO_LABEL[i.applicable_to] ?? i.applicable_to} color="#6b7280" />
                {i.is_critical && <StatusPill label="Critical" color="#dc2626" />}
                <Toggle checked={!!i.is_critical} disabled={togglingId === i.item_id} onChange={val => handleToggleCritical(i.item_id, val)} />
                <button onClick={() => navigate(`/checklist/${i.item_id}/edit`)} className="px-2.5 py-1 rounded text-xs font-semibold text-forest-2 border border-forest-2/30 hover:bg-forest-2/10 transition-colors">Update</button>
                <button onClick={() => setPendingDelete(i)} disabled={deletingId === i.item_id} className="px-2.5 py-1 rounded text-xs font-semibold text-red-500 border border-red-200 hover:bg-red-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">Delete</button>
              </div>
            </>
          )}
          renderRow={(i, idx, start) => (
            <>
              <td className="px-4 py-3 text-gray-400 text-xs">{start + idx}</td>
              <td className="px-4 py-3 font-mono text-xs font-bold text-gray-500">{i.item_id}</td>
              <td className="px-4 py-3 text-gray-500">{i.domain_label ?? DOMAIN_LABELS[i.domain] ?? i.domain}</td>
              <td className="px-4 py-3 text-ink max-w-md">
                <p className="truncate">{i.question_text}</p>
                {i.helper_text && <p className="text-xs text-gray-400 truncate">{i.helper_text}</p>}
              </td>
              <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{APPLICABLE_TO_LABEL[i.applicable_to] ?? i.applicable_to}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <Toggle checked={!!i.is_critical} disabled={togglingId === i.item_id} onChange={val => handleToggleCritical(i.item_id, val)} />
                  {i.is_critical && <StatusPill label="Critical" color="#dc2626" />}
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/checklist/${i.item_id}/edit`)}
                    className="px-2.5 py-1 rounded text-xs font-semibold text-forest-2 border border-forest-2/30 hover:bg-forest-2/10 transition-colors"
                  >
                    Update
                  </button>
                  <button
                    disabled={deletingId === i.item_id}
                    onClick={() => setPendingDelete(i)}
                    className="px-2.5 py-1 rounded text-xs font-semibold text-red-500 border border-red-200 hover:bg-red-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Delete
                  </button>
                </div>
              </td>
            </>
          )}
        />
      </motion.div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete Checklist Item"
        message={pendingDelete ? `Delete "${pendingDelete.question_text}"? This cannot be undone. If it's referenced by any existing assessment, the delete will be refused.` : ''}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        confirmLoading={!!deletingId}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      <DomainManagerModal
        open={domainManagerOpen}
        onClose={() => setDomainManagerOpen(false)}
        onChanged={() => fetchChecklist()}
      />
    </div>
  );
};

export default ChecklistManagement;
