import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ncList } from '../../../services/ncServices';
import NonComplianceFilters from './components/NonComplianceFilters';
import NonComplianceTable from './components/NonComplianceTable';
import { DEFAULT_PAGE_LIMIT, NC_STATUS_ACTIVE } from './nonComplianceConstants';
import { NON_COMPLIANCE_ALLOWED_ROLES as ALLOWED_ROLES } from '../users/userConstants';
import { useRequireRole } from '../../../hooks/useRequireRole';

const NonCompliance = () => {
  useRequireRole({ allow: ALLOWED_ROLES });
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const page = Number(searchParams.get('page') ?? '1');
  const limit = Number(searchParams.get('limit') ?? String(DEFAULT_PAGE_LIMIT));
  const status = searchParams.get('status') ?? NC_STATUS_ACTIVE;
  const dzongkhagId = searchParams.get('dzongkhag_id') ?? '';
  const farmType = searchParams.get('farm_type') ?? '';
  const identifiedFrom = searchParams.get('identified_from') ?? '';
  const identifiedTo = searchParams.get('identified_to') ?? '';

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

  const fetchItems = useCallback(async (ignoreRef) => {
    setLoading(true);
    try {
      const params = { page, limit, sort_by: 'days_overdue', sort_desc: true };
      if (status) params.status = status;
      if (dzongkhagId) params.dzongkhag_id = dzongkhagId;
      if (farmType) params.farm_type = farmType;
      if (identifiedFrom) params.identified_from = identifiedFrom;
      if (identifiedTo) params.identified_to = identifiedTo;
      const res = await ncList('GET', params);
      if (ignoreRef?.current) return;
      setItems(res.data?.items ?? []);
      setTotal(res.data?.total ?? 0);
    } catch { /* ApiUtils already showed the error. */ } finally { if (!ignoreRef?.current) setLoading(false); }
  }, [page, limit, status, dzongkhagId, farmType, identifiedFrom, identifiedTo]);

  useEffect(() => {
    const ignoreRef = { current: false };
    fetchItems(ignoreRef);
    return () => { ignoreRef.current = true; };
  }, [fetchItems]);

  return (
    <div className="flex-1 min-h-full bg-sage p-4 pb-20 sm:pb-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1400px] mx-auto space-y-4"
      >
        <div className="bg-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink">Non-Compliances</h2>
            <p className="text-sm text-gray-400 mt-0.5">Track and follow up on active and closed non-compliances</p>
          </div>
        </div>

        <NonComplianceFilters
          status={status}
          dzongkhagId={dzongkhagId}
          farmType={farmType}
          identifiedFrom={identifiedFrom}
          identifiedTo={identifiedTo}
          onStatusChange={v => setFilter('status', v)}
          onDzongkhagChange={v => setFilter('dzongkhag_id', v)}
          onFarmTypeChange={v => setFilter('farm_type', v)}
          onIdentifiedFromChange={v => setFilter('identified_from', v)}
          onIdentifiedToChange={v => setFilter('identified_to', v)}
        />

        <NonComplianceTable
          items={items}
          page={page}
          total={total}
          limit={limit}
          loading={loading}
          onPageChange={p => setParam({ page: p === 1 ? '' : p })}
          onLimitChange={val => setParam({ limit: val === DEFAULT_PAGE_LIMIT ? '' : val, page: '' })}
        />
      </motion.div>
    </div>
  );
};

export default NonCompliance;
