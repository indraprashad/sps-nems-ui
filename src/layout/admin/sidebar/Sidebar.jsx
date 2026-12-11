import { useState, useContext, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import { motion } from 'motion/react';
import { StateContext, DispatchContext } from '../../../store';
import { logout } from '../../../services/authServices';
import { changePassword } from '../../../services/userServices';
import { getUnreadCount } from '../../../services/notificationServices';
import { SNACKBAR_OPEN } from '../../../reducers';
import { ROLES } from '../../pages/users/userConstants';
import SignOutDialog from '../../../components/SignOutDialog';
import ChangePasswordModal from '../../pages/users/components/ChangePasswordModal';
import MobileTopBar from './components/MobileTopBar';
import SidebarProfileCard from './components/SidebarProfileCard';
import SidebarNav from './components/SidebarNav';
import useOfflineSync from './hooks/useOfflineSync';

const ROLE_LABEL = Object.fromEntries(ROLES.map(r => [r.value, r.label]));

const Sidebar = () => {
  const state = useContext(StateContext);
  const dispatch = useContext(DispatchContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { syncingOffline, progress: syncProgress, handleSyncOffline } = useOfflineSync(dispatch);

  const user = state?.user;
  const isNotificationsActive = location.pathname === '/notifications';

  useEffect(() => {
    let ignore = false;
    getUnreadCount()
      .then(res => { if (!ignore) setUnreadCount(res.data?.unread_count ?? 0); })
      .catch(() => { });
    return () => { ignore = true; };
  }, [location.pathname]);

  const goToNotifications = () => { navigate('/notifications'); setIsMobileMenuOpen(false); };
  const goToProfile = () => { navigate('/profile'); setIsMobileMenuOpen(false); };
  const goToHome = () => { navigate('/'); setIsMobileMenuOpen(false); };

  const handleLogoutConfirm = async () => {
    setLoggingOut(true);
    await logout(dispatch).catch(() => { });
    navigate('/');
  };

  const handleChangePassword = async (form) => {
    await changePassword(form);
    dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: 'success', message: 'Password updated successfully' } });
    setShowChangePassword(false);
  };

  return (
    <>
      <MobileTopBar
        userName={user?.name}
        isMenuOpen={isMobileMenuOpen}
        isNotificationsActive={isNotificationsActive}
        unreadCount={unreadCount}
        onOpenMenu={() => setIsMobileMenuOpen(true)}
        onNotificationsClick={goToNotifications}
      />

      {isMobileMenuOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="lg:hidden fixed inset-0 z-[45] bg-black/60 backdrop-blur-sm block w-full h-full p-0 border-0 cursor-default"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:relative top-0 left-0 z-50 h-screen w-[300px] lg:w-[280px] overflow-hidden transition-transform duration-300 ease-in-out font-sans ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        style={{ height: '100dvh' }}
      >
        <div className="absolute inset-0 bg-sage border-r border-black/10" />
        <div className="relative z-10 flex h-full flex-col pt-5 lg:pt-10 overflow-hidden">

          <motion.button
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden absolute top-4 right-4 z-20 flex items-center gap-1.5 px-3 h-8 rounded-full bg-white border border-[#C5D8CB] text-ink/60 hover:text-ink hover:bg-[#D6E8DB] transition-all text-xs font-medium shadow-sm"
            whileTap={{ scale: 0.95 }}
            aria-label="Close menu"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close</span>
          </motion.button>

          <SidebarProfileCard
            userName={user?.name}
            roleLabel={ROLE_LABEL[user?.role]}
            isNotificationsActive={isNotificationsActive}
            unreadCount={unreadCount}
            onProfileClick={goToProfile}
            onChangePassword={() => setShowChangePassword(true)}
            onNotificationsClick={goToNotifications}
            onHomeClick={goToHome}
            onSyncOffline={handleSyncOffline}
            syncingOffline={syncingOffline}
            syncProgress={syncProgress}
          />

          <SidebarNav userRole={user?.role} onNavigate={() => setIsMobileMenuOpen(false)} />

          <div className="shrink-0 px-5 pt-4 border-t border-[#C5D8CB]" style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}>
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-forest-2 hover:scale-[1.01] shadow-sm"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
              Logout
            </button>
          </div>

        </div>
      </aside>

      <SignOutDialog
        open={showLogoutConfirm}
        loggingOut={loggingOut}
        onConfirm={handleLogoutConfirm}
        onCancel={() => setShowLogoutConfirm(false)}
      />

      <ChangePasswordModal
        open={showChangePassword}
        onClose={() => setShowChangePassword(false)}
        onSuccess={handleChangePassword}
      />
    </>
  );
};

export default Sidebar;
