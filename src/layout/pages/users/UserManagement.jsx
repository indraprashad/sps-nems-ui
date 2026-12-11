import { motion } from 'motion/react';
import { UserPlus } from 'lucide-react';
import ConfirmDialog from '../../../common/ConfirmDialog/ConfirmDialog';
import UserFilters from './components/UserFilters';
import UserTable from './components/UserTable';
import UserFormModal from './components/UserFormModal';
import { Btn } from './components/ui';
import { DEFAULT_PAGE_LIMIT } from './userConstants';
import useUserManagement from './components/useUserManagement';

const UserManagement = () => {
  const {
    users, total, page, limit, searchTerm, filterRole, filterActive, loading,
    dialogOpen, editingUser, confirmOpen, isSaving, isToggling, isDeleting,
    setFilter, setParam, openCreate, openEdit, handleSave, handleDelete,
    handleConfirmDelete, handleToggleStatus, closeDialog, cancelDelete,
  } = useUserManagement();

  return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1400px] mx-auto space-y-4"
      >
        <div className="bg-white rounded-xl p-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold text-ink">User Management</h2>
            <p className="text-sm text-gray-400 mt-0.5 hidden sm:block">Manage system users, roles and access</p>
          </div>
          <div className="flex shrink-0 items-center">
            <Btn onClick={openCreate}><UserPlus className="w-4 h-4" /><span className="hidden sm:inline">Add User</span></Btn>
          </div>
        </div>

        <UserFilters
          searchTerm={searchTerm}
          filterRole={filterRole}
          filterActive={filterActive}
          onSearchChange={v => setFilter('search', v)}
          onRoleChange={v => setFilter('role', v)}
          onActiveChange={v => setFilter('is_active', v)}
        />

        <UserTable
          users={users}
          page={page}
          total={total}
          limit={limit}
          loading={loading}
          onEdit={openEdit}
          onDelete={handleDelete}
          onPageChange={p => setParam({ page: p === 1 ? '' : p })}
          onLimitChange={val => setParam({ limit: val === DEFAULT_PAGE_LIMIT ? '' : val, page: '' })}
        />
      </motion.div>

      <ConfirmDialog
        open={confirmOpen}
        title="Deactivate User"
        message="This will block the user from logging in. Their data will be preserved."
        confirmLabel="Deactivate"
        cancelLabel="Cancel"
        variant="danger"
        confirmLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={cancelDelete}
      />

      <UserFormModal
        open={dialogOpen}
        onClose={closeDialog}
        editingUser={editingUser}
        onSave={handleSave}
        onToggleStatus={handleToggleStatus}
        isSaving={isSaving}
        isToggling={isToggling}
      />
    </div>
  );
};

export default UserManagement;
