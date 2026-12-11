import { StatusPill } from './ui';
import { ResponsiveTable } from '../../../../components/ResponsiveTable';
import { ROLE_COLORS, ROLES, PAGE_LIMIT_OPTIONS } from '../userConstants';

const roleLabel = val => ROLES.find(r => r.value === val)?.label ?? val;

const RoleBadge = ({ role }) => (
  <StatusPill label={roleLabel(role)} color={ROLE_COLORS[role] ?? '#6b7280'} />
);

const StatusBadge = ({ isActive }) => (
  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
    {isActive ? 'Active' : 'Inactive'}
  </span>
);

const COLUMNS = [
  { header: '#', skeletonClassName: 'h-3 w-4' },
  { header: 'Name', skeletonClassName: 'h-4 w-32' },
  { header: 'Username', skeletonClassName: 'h-4 w-28' },
  { header: 'Email', skeletonClassName: 'h-4 w-44' },
  { header: 'Role', skeletonClassName: 'h-5 w-20 rounded-full' },
  { header: 'Dzongkhag', className: 'hidden lg:table-cell', skeletonClassName: 'h-4 w-24' },
  { header: 'Status', skeletonClassName: 'h-5 w-16 rounded-full' },
  { header: 'Actions', skeletonClassName: 'w-4 h-4 rounded' },
];

const RowActions = ({ user, onEdit, onDelete, className = '' }) => (
  <div className={`flex items-center gap-3 ${className}`}>
    <button onClick={() => onEdit(user)} className="px-2.5 py-1 rounded text-xs font-semibold text-forest-2 border border-forest-2/30 hover:bg-forest-2/10 transition-colors">
      Update
    </button>
    <button onClick={() => onDelete(user.id)} disabled={!user.is_active} className="px-2.5 py-1 rounded text-xs font-semibold text-red-500 border border-red-200 hover:bg-red-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
      Deactivate
    </button>
  </div>
);

const UserTable = ({ users, page, total, limit, loading, onEdit, onDelete, onPageChange, onLimitChange }) => (
  <ResponsiveTable
    columns={COLUMNS}
    rows={users}
    rowKey={u => u.id}
    loading={loading}
    emptyLabel="No users found"
    page={page} total={total} limit={limit}
    onPageChange={onPageChange} onLimitChange={onLimitChange} limitOptions={PAGE_LIMIT_OPTIONS}
    renderMobileCard={u => (
      <>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-ink text-sm truncate">{u.full_name}</p>
            {u.username && <p className="text-xs text-gray-500 mt-0.5 truncate">@{u.username}</p>}
            <p className="text-xs text-gray-400 mt-0.5 truncate">{u.email}</p>
          </div>
          <RowActions user={u} onEdit={onEdit} onDelete={onDelete} className="shrink-0" />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <RoleBadge role={u.role} />
          <StatusBadge isActive={u.is_active} />
          {u.dzongkhag && <span className="text-xs text-gray-400">{u.dzongkhag}</span>}
        </div>
      </>
    )}
    renderRow={(u, i, start) => (
      <>
        <td className="px-4 py-3 text-gray-400 text-xs">{start + i}</td>
        <td className="px-4 py-3 font-semibold text-ink">{u.full_name}</td>
        <td className="px-4 py-3 text-gray-500">{u.username}</td>
        <td className="px-4 py-3 text-gray-500">{u.email}</td>
        <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
        <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{u.dzongkhag}</td>
        <td className="px-4 py-3"><StatusBadge isActive={u.is_active} /></td>
        <td className="px-4 py-3"><RowActions user={u} onEdit={onEdit} onDelete={onDelete} /></td>
      </>
    )}
  />
);

export default UserTable;
