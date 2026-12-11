import { useState, useEffect, useContext, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { userList, userAction, setUserDzongkhags } from '../../../../services/userServices';
import { DispatchContext } from '../../../../store';
import { SNACKBAR_OPEN } from '../../../../reducers';
import { DEFAULT_PAGE_LIMIT, ROLE_ADMIN } from '../userConstants';
import { useRequireRole } from '../../../../hooks/useRequireRole';

const useUserManagement = () => {
  useRequireRole({ allow: [ROLE_ADMIN] });
  const dispatch = useContext(DispatchContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const page = Number(searchParams.get('page') ?? '1');
  const limit = Number(searchParams.get('limit') ?? String(DEFAULT_PAGE_LIMIT));
  const searchTerm = searchParams.get('search') ?? '';
  const filterRole = searchParams.get('role') ?? '';
  const filterActive = searchParams.get('is_active') ?? '';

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

  const notify = (message, severity = 'success') =>
    dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity, message } });

  const fetchUsers = useCallback(async (ignoreRef) => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (searchTerm) params.search = searchTerm;
      if (filterRole) params.role = filterRole;
      if (filterActive !== '') params.is_active = filterActive === 'true';
      const res = await userList('GET', params);
      if (ignoreRef?.current) return;
      setUsers(res.data?.items ?? []);
      setTotal(res.data?.total ?? 0);
    } catch {
        // ApiUtils already showed the error.
    } finally {
      if (!ignoreRef?.current) setLoading(false);
    }
  }, [page, limit, searchTerm, filterRole, filterActive]);

  useEffect(() => {
    const ignoreRef = { current: false };
    fetchUsers(ignoreRef);
    return () => { ignoreRef.current = true; };
  }, [fetchUsers]);

  const openCreate = () => { setEditingUser(null); setDialogOpen(true); };
  const openEdit = u => { setEditingUser(u); setDialogOpen(true); };

  const handleSave = async (form, jurisdictionDzongkhagIds) => {
    setIsSaving(true);
    try {
      if (editingUser) {
        await userAction('PATCH', editingUser.id, null, form);
        if (jurisdictionDzongkhagIds !== undefined) {
          await setUserDzongkhags(editingUser.id, jurisdictionDzongkhagIds);
        }
        notify('User updated successfully');
      } else {
        const res = await userList('POST', null, form);
        if (jurisdictionDzongkhagIds !== undefined && res.data?.id) {
          await setUserDzongkhags(res.data.id, jurisdictionDzongkhagIds);
        }
        notify('User created. A temporary password has been emailed.');
      }
      setDialogOpen(false);
      fetchUsers();
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = id => { setPendingDeleteId(id); setConfirmOpen(true); };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await userAction('DELETE', pendingDeleteId, null, null);
      notify('User deactivated');
      fetchUsers();
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setIsDeleting(false);
      setConfirmOpen(false);
      setPendingDeleteId(null);
    }
  };

  const handleToggleStatus = async (u) => {
    setIsToggling(true);
    try {
      await userAction('PATCH', u.id, null, { is_active: !u.is_active });
      notify(`User ${u.is_active ? 'deactivated' : 'activated'}`);
      setDialogOpen(false);
      fetchUsers();
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setIsToggling(false);
    }
  };

  return {
    users, total, page, limit, searchTerm, filterRole, filterActive, loading,
    dialogOpen, editingUser, confirmOpen, isSaving, isToggling, isDeleting,
    setFilter, setParam, openCreate, openEdit, handleSave, handleDelete,
    handleConfirmDelete, handleToggleStatus,
    closeDialog: () => setDialogOpen(false),
    cancelDelete: () => { setConfirmOpen(false); setPendingDeleteId(null); },
  };
};

export default useUserManagement;
