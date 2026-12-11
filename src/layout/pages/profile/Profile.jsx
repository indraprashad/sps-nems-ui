import { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Mail, Phone, MapPin, MapPinned, Building2, ShieldCheck, Calendar, Clock, Lock, LogOut, Download } from 'lucide-react';
import { StateContext, DispatchContext } from '../../../store';
import { changePassword, getUserDzongkhags } from '../../../services/userServices';
import { logout } from '../../../services/authServices';
import { usePwaInstall } from '../../../hooks/usePwaInstall';
import ChangePasswordModal from '../users/components/ChangePasswordModal';
import SignOutDialog from '../../../components/SignOutDialog';
import BfdaLogo from '../../../assets/Bfda-Logo.png';
import { titleCase, formatDateTime } from '../../../utils/format';
import { JURISDICTION_SCOPED_ROLES } from '../users/userConstants';

const fmt = (val) => titleCase(val) ?? '—';
const fmtDate = (val) => formatDateTime(val) ?? '—';

const ROLE_COVER = {
  admin: {
    bg: 'from-[#0a1f17] via-[#0e2b1f] to-[#163829]',
    accent: '#c2410c',
    badge: 'bg-orange-500/15 text-orange-200 border-orange-500/30',
    dot: 'bg-orange-400',
    line: 'from-orange-600 via-orange-400 to-transparent',
    label: 'Administrator',
    icon: ShieldCheck,
  },
  inspector: {
    bg: 'from-[#0a1525] via-[#0e2240] to-[#12305a]',
    accent: '#3b82f6',
    badge: 'bg-blue-500/15 text-blue-200 border-blue-500/30',
    dot: 'bg-blue-400',
    line: 'from-blue-600 via-blue-400 to-transparent',
    label: 'Field Inspector',
    icon: ShieldCheck,
  },
  officer: {
    bg: 'from-[#15102a] via-[#1e1540] to-[#251852]',
    accent: '#8b5cf6',
    badge: 'bg-purple-500/15 text-purple-200 border-purple-500/30',
    dot: 'bg-purple-400',
    line: 'from-purple-600 via-purple-400 to-transparent',
    label: 'Officer',
    icon: ShieldCheck,
  },
};

const InfoCard = ({ icon: Icon, label, value, className = '' }) => (
  <div className={`bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-start gap-4 hover:shadow-md transition-all duration-200 ${className}`}>
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-2/8 shrink-0">
      <Icon className="h-4 w-4 text-forest-2" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-[11px] text-gray-400 uppercase tracking-wider font-medium mb-1">{label}</p>
      <p className="text-sm font-semibold text-ink">{value || '—'}</p>
    </div>
  </div>
);

const Profile = () => {
  const state = useContext(StateContext);
  const dispatch = useContext(DispatchContext);
  const navigate = useNavigate();
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const { isInstallable, isInstalled, promptInstall } = usePwaInstall();
  const user = state?.user;
  const isJurisdictionScoped = JURISDICTION_SCOPED_ROLES.includes(user?.role);
  const [jurisdiction, setJurisdiction] = useState([]);
  const [loadingJurisdiction, setLoadingJurisdiction] = useState(false);

  useEffect(() => {
    if (!isJurisdictionScoped || !user?.id) { setJurisdiction([]); return; }
    let ignore = false;
    setLoadingJurisdiction(true);
    getUserDzongkhags(user.id)
      .then(res => { if (!ignore) setJurisdiction(res.data?.dzongkhags ?? []); })
      .catch(() => { if (!ignore) setJurisdiction([]); })
      .finally(() => { if (!ignore) setLoadingJurisdiction(false); });
    return () => { ignore = true; };
  }, [isJurisdictionScoped, user?.id]);

  const handleChangePassword = async (form) => {
    await changePassword(form);
    setShowChangePassword(false);
  };

  const handleLogoutConfirm = async () => {
    setLoggingOut(true);
    await logout(dispatch).catch(() => { });
    navigate('/');
  };

  const isActive = user?.status?.toLowerCase() === 'active';
  const cover = ROLE_COVER[user?.role?.toLowerCase()] ?? ROLE_COVER.admin;
  const RoleIcon = cover.icon;

  return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-[1400px] mx-auto space-y-4"
      >

        <div className={`relative rounded-2xl overflow-hidden bg-gradient-to-br ${cover.bg} shadow-sm`}>
          <div className="absolute right-0 top-0 bottom-0 w-72 lg:w-96 flex items-end justify-end pr-6 lg:pr-10 pb-4 pointer-events-none select-none">
            <img
              src={BfdaLogo}
              alt=""
              className="w-52 h-52 lg:w-64 lg:h-64 object-contain opacity-[0.12]"
              style={{ filter: 'grayscale(30%)' }}
            />
          </div>

          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
            backgroundSize: '48px 48px'
          }} />

          <div className="relative z-10 p-6 lg:p-8 flex items-start gap-5 lg:gap-7">
            <div className="shrink-0 mt-6">
              <div className="h-24 w-24 lg:h-28 lg:w-28 rounded-2xl border-2 border-white/20 bg-white/5 backdrop-blur-sm overflow-hidden flex items-center justify-center shadow-xl">
                <img src={BfdaLogo} alt="BFDA" className="w-18 h-18 lg:w-22 lg:h-22 object-contain" />
              </div>
            </div>

            <div className="flex-1 min-w-0 pt-5 lg:pt-6">
              <h1 className="text-white text-2xl lg:text-4xl font-bold tracking-tight leading-tight mb-2">
                {user?.name || '—'}
              </h1>

              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-widest uppercase border backdrop-blur-sm mb-2 ${cover.badge}`}>
                <RoleIcon className="h-2.5 w-2.5" />
                {cover.label}
              </span>

              <div className="flex items-center gap-2 text-white/60 text-sm">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{user?.email || '—'}</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 px-6 lg:px-8 pb-6 flex items-center justify-end gap-3">
            <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border bg-white/10 text-white border-white/20 backdrop-blur-sm`}>
              <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-gray-400'}`} />
              {fmt(user?.status) || 'Unknown'}
            </span>
            {isInstallable && !isInstalled && (
              <motion.button
                onClick={promptInstall}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 px-5 py-2 rounded-full bg-white text-ink hover:bg-forest-2 hover:text-white text-sm font-semibold transition-all duration-200 shadow-sm"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </motion.button>
            )}
            <motion.button
              onClick={() => setShowChangePassword(true)}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-5 py-2 rounded-full bg-white text-ink hover:bg-forest-2 hover:text-white text-sm font-semibold transition-all duration-200 shadow-sm"
            >
              <Lock className="h-3.5 w-3.5" />
              Change Password
            </motion.button>
            <motion.button
              onClick={() => setShowLogoutConfirm(true)}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-5 py-2 rounded-full bg-white/10 text-white border border-white/20 backdrop-blur-sm hover:bg-red-500 hover:border-red-500 text-sm font-semibold transition-all duration-200 shadow-sm"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </motion.button>
          </div>

          <div className={`absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r ${cover.line}`} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <InfoCard icon={Mail} label="Email Address" value={user?.email} className="sm:col-span-2" />
          <InfoCard icon={Phone} label="Phone Number" value={user?.phone} />
          <InfoCard icon={Building2} label="Office" value={user?.office} />
          <InfoCard icon={MapPin} label="Dzongkhag" value={user?.dzongkhag} />
          <InfoCard icon={ShieldCheck} label="Role" value={fmt(user?.role)} />
          <InfoCard icon={Calendar} label="Joined" value={fmtDate(user?.created_at)} />
          <InfoCard icon={Clock} label="Last Updated" value={fmtDate(user?.updated_at)} />
        </div>

        {isJurisdictionScoped && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-2/8 shrink-0">
                <MapPinned className="h-4 w-4 text-forest-2" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-gray-400 uppercase tracking-wider font-medium mb-1">My Jurisdiction</p>
                {loadingJurisdiction ? (
                  <p className="text-sm text-gray-400">Loading…</p>
                ) : jurisdiction.length === 0 ? (
                  <p className="text-sm text-gray-400">No dzongkhags have been assigned to your jurisdiction yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {jurisdiction.map(d => (
                      <span
                        key={d.id}
                        className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-forest-2/8 text-forest-2"
                      >
                        {d.name}
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-[11px] text-gray-400 mt-2">
                  Farms and assessments you can access are scoped to these dzongkhags.
                </p>
              </div>
            </div>
          </div>
        )}

      </motion.div>

      <ChangePasswordModal
        open={showChangePassword}
        onClose={() => setShowChangePassword(false)}
        onSuccess={handleChangePassword}
      />

      <SignOutDialog
        open={showLogoutConfirm}
        loggingOut={loggingOut}
        onConfirm={handleLogoutConfirm}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </div>
  );
};

export default Profile;
