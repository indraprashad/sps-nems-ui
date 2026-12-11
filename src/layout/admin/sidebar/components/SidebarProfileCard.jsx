import { Bell, Home, KeyRound, DownloadCloud, Loader2 } from 'lucide-react';
import BfdaLogo from '../../../../assets/Bfda-Logo.png';
import { formatName } from '../sidebarUtils';

const SyncProgressBar = ({ done, total }) => {
  const percent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return (
    <div className="mt-2" role="progressbar" aria-label="Offline sync progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E7EFE9]">
        <div className="h-full rounded-full bg-forest transition-[width] duration-200 ease-out" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 text-center text-[11px] font-medium tabular-nums text-forest-2">
        {total > 0 ? `Syncing ${done}/${total}` : 'Preparing…'}
      </p>
    </div>
  );
};

const SidebarProfileCard = ({
  userName, roleLabel, isNotificationsActive, unreadCount = 0,
  onProfileClick, onChangePassword, onNotificationsClick, onHomeClick,
  onSyncOffline, syncingOffline, syncProgress,
}) => (
  <div className="shrink-0 px-4 pt-8 lg:pt-0 pb-3 border-b border-[#C5D8CB]">
    <div className="rounded-2xl border border-[#C5D8CB] bg-white px-3 py-3 shadow-sm">
      <div className="flex items-center gap-2.5">
        <button
          onClick={onProfileClick}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E7EFE9] border border-[#C5D8CB] shadow-sm flex-shrink-0 overflow-hidden hover:ring-2 hover:ring-forest/30 transition-all"
        >
          <img src={BfdaLogo} alt="BFDA" className="w-6 h-6 object-contain" />
        </button>
        <button
          onClick={onProfileClick}
          className="min-w-0 flex-1 text-left hover:opacity-70 transition-opacity"
        >
          <p className="truncate text-sm font-semibold text-ink">{formatName(userName) || 'User'}</p>
          <p className="truncate text-xs text-forest-2">{roleLabel || 'System User'}</p>
        </button>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={onChangePassword}
            aria-label="Change password"
            title="Change Password"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E7EFE9] hover:bg-[#D6E8DB] transition-colors duration-200"
          >
            <KeyRound className="h-4 w-4 text-forest" />
          </button>
          <button
            aria-label="Notifications"
            onClick={onNotificationsClick}
            className={`relative flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-200 ${isNotificationsActive
              ? 'bg-forest text-white shadow-md'
              : 'bg-[#E7EFE9] hover:bg-[#D6E8DB] text-forest'
              }`}
          >
            <Bell className="h-4 w-4" />
            {!isNotificationsActive && unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-saffron px-1 text-[10px] font-bold text-white leading-none">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
    <p className="mt-2 text-center text-[11px] font-semibold tracking-[0.12em] uppercase text-forest-2/60">Biosecurity System</p>
    <div className="mt-1.5 flex items-center gap-2">
      <button
        onClick={onHomeClick}
        className="flex flex-1 items-center justify-center gap-1.5 text-xs font-medium text-forest-2 hover:text-forest transition-colors"
      >
        <Home className="h-3.5 w-3.5" />
        Home
      </button>
      <span className="h-3.5 w-px bg-[#C5D8CB]" aria-hidden="true" />
      <button
        onClick={onSyncOffline}
        disabled={syncingOffline}
        title="Download farms, assessments, and location data for offline use"
        className="flex flex-1 items-center justify-center gap-1.5 text-xs font-medium text-forest-2 hover:text-forest transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {syncingOffline
          ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
          : <DownloadCloud className="h-3.5 w-3.5" />}
        {syncingOffline ? 'Syncing…' : 'Sync Offline'}
      </button>
    </div>
    {syncingOffline && syncProgress && <SyncProgressBar {...syncProgress} />}
  </div>
);

export default SidebarProfileCard;
