import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAuditLogs } from '../../../../services/auditServices';
import { ROLE_ADMIN } from '../../users/userConstants';
import { useRequireRole } from '../../../../hooks/useRequireRole';
import { DEFAULT_PAGE_LIMIT } from '../auditConstants';

const useAuditLogs = () => {
  useRequireRole({ allow: [ROLE_ADMIN] });
  const [searchParams, setSearchParams] = useSearchParams();
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const page = Number(searchParams.get('page') ?? '1');
  const limit = Number(searchParams.get('limit') ?? String(DEFAULT_PAGE_LIMIT));
  const eventType = searchParams.get('event_type') ?? '';
  const dateFrom = searchParams.get('date_from') ?? '';
  const dateTo = searchParams.get('date_to') ?? '';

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

  const fetchLogs = useCallback(async (ignoreRef) => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (eventType) params.event_type = eventType;
      if (dateFrom) params.date_from = new Date(dateFrom).toISOString().replace('Z', '');
      if (dateTo) {
        const exclusiveEnd = new Date(dateTo);
        exclusiveEnd.setDate(exclusiveEnd.getDate() + 1);
        params.date_to = exclusiveEnd.toISOString().replace('Z', '');
      }
      const res = await getAuditLogs(params);
      if (ignoreRef?.current) return;
      setLogs(res.data?.items ?? []);
      setTotal(res.data?.total ?? 0);
    } catch {
        // ApiUtils already showed the error.
    } finally {
      if (!ignoreRef?.current) setLoading(false);
    }
  }, [page, limit, eventType, dateFrom, dateTo]);

  useEffect(() => {
    const ignoreRef = { current: false };
    fetchLogs(ignoreRef);
    return () => { ignoreRef.current = true; };
  }, [fetchLogs]);

  return {
    logs, total, page, limit, eventType, dateFrom, dateTo, loading,
    setFilter, setParam,
  };
};

export default useAuditLogs;
