import { motion } from 'motion/react';
import { Bell, Menu } from 'lucide-react';
import { getGreeting, formatName } from '../sidebarUtils';

const MobileTopBar = ({ userName, isMenuOpen, isNotificationsActive, unreadCount = 0, onOpenMenu, onNotificationsClick }) => (
  <div className={`lg:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 h-14 bg-sage border-b border-[#C5D8CB] shadow-sm transition-opacity duration-200 ${isMenuOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
    <div className="flex items-center gap-2.5 min-w-0">
      <motion.button
        onClick={onOpenMenu}
        className="flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-[#C5D8CB] text-ink shadow-sm shrink-0"
        whileTap={{ scale: 0.93 }}
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </motion.button>

      <div className="min-w-0 text-left">
        <p className="text-[10px] text-gray-500 leading-tight truncate">{getGreeting()},</p>
        <p className="text-sm font-bold text-ink leading-tight truncate max-w-[160px]">{formatName(userName) || 'User'}</p>
      </div>
    </div>

    <div className="flex items-center gap-2.5 min-w-0 shrink-0">
      <button
        onClick={onNotificationsClick}
        aria-label="Notifications"
        className={`relative flex items-center justify-center h-9 w-9 rounded-xl shadow-sm shrink-0 transition-all duration-200 ${isNotificationsActive
          ? 'bg-forest text-white'
          : 'bg-white border border-[#C5D8CB] text-forest hover:bg-[#D6E8DB]'
          }`}
      >
        <Bell className="w-4 h-4" />
        {!isNotificationsActive && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-saffron px-1 text-[10px] font-bold text-white leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    </div>
  </div>
);

export default MobileTopBar;
