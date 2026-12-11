import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard, FileText, FilePlus2, BarChart3, Database, Settings, Users, ScrollText, Mail,
  RotateCcw, Home, ShieldCheck, X,
} from 'lucide-react';
import { can } from '../lib/permissions';
import { cls } from '../lib/utils';
import { spsPath } from '../lib/spsPath';
import { EXTRA_ROUTES } from '../extraRoutes';
import SidebarUserCard from './SidebarUserCard';

export const SPS_VERSION = 'v0.1.0';
export const SPS_BUILD = '2026-12-11';

const CORE = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard', end: true },
  { to: '/enquiries', label: 'Enquiry Register', icon: FileText, perm: 'enquiry.view', end: true },
  { to: '/enquiries/new', label: 'Register Enquiry', icon: FilePlus2, perm: 'enquiry.create' },
  { to: '/reopen-requests', label: 'Reopening Requests', icon: RotateCcw, perm: 'reopen.approve', badge: 'reopen' },
  { to: '/reports', label: 'Reports', icon: BarChart3, perm: 'reports' },
];
const ADMIN = [
  { to: '/users', label: 'User Management', icon: Users, perm: 'users' },
  { to: '/masters', label: 'Master Management', icon: Database, perm: 'masters' },
  { to: '/settings', label: 'System Settings', icon: Settings, perm: 'settings' },
  { to: '/audit', label: 'Audit Trail', icon: ScrollText, perm: 'audit' },
];

/** Core + admin links plus the extra pages registered in extraRoutes.jsx, grouped by section. */
function sections() {
  const groups = [{ title: null, items: CORE }, { title: 'Administration', items: [...ADMIN] }];
  EXTRA_ROUTES.forEach((r) => {
    const item = { to: `/${r.path.replace(/^\//, '')}`, label: r.label, icon: r.icon || ShieldCheck, perm: r.perm };
    const title = r.section || 'Administration';
    const g = groups.find((x) => x.title === title) || (groups.push({ title, items: [] }), groups[groups.length - 1]);
    g.items.push(item);
  });
  return groups;
}

const linkCls = ({ isActive }) => cls(
  'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-300',
  isActive ? 'bg-[#1A6B58] text-white' : 'text-emerald-50/85 hover:bg-white/10',
);

export default function LayoutSidebar({ me, pendingReopen, open, onClose, onLogout, onReset }) {
  return (
    <aside
      id="sps-sidebar"
      aria-label="SPS-NEMS navigation"
      className={cls(
        'no-print fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] flex-col bg-[#10463A] text-emerald-50 transition-transform md:static md:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
    >
      <div className="flex items-start justify-between border-b border-white/10 px-5 py-4">
        <Link to={spsPath('/')} onClick={onClose} className="rounded outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
          <div className="flex items-center gap-2 text-lg font-bold tracking-wide"><ShieldCheck size={20} aria-hidden="true" /> SPS-NEMS</div>
          <div className="text-xs text-emerald-200">BFDA National Enquiry Point</div>
        </Link>
        <button type="button" onClick={onClose} className="rounded p-1 text-emerald-100 hover:bg-white/10 md:hidden" aria-label="Close menu"><X size={18} /></button>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto p-3" aria-label="Main">
        {sections().map((g) => {
          const items = g.items.filter((n) => can(me, n.perm));
          if (!items.length) return null;
          return (
            <div key={g.title || 'main'}>
              {g.title && <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">{g.title}</div>}
              <ul className="space-y-0.5">
                {items.map((n) => (
                  <li key={n.to}>
                    <NavLink to={spsPath(n.to)} end={n.end} onClick={onClose} className={linkCls}>
                      <n.icon size={17} aria-hidden="true" /> <span className="flex-1">{n.label}</span>
                      {n.badge === 'reopen' && pendingReopen > 0 && (
                        <span className="rounded-full bg-amber-400 px-1.5 text-xs font-semibold text-amber-950" aria-label={`${pendingReopen} pending`}>{pendingReopen}</span>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}

        <div>
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">Demo tools</div>
          <ul className="space-y-0.5">
            <li><NavLink to={spsPath('/outbox')} onClick={onClose} className={linkCls}><Mail size={17} aria-hidden="true" /> Email / SMS Outbox</NavLink></li>
            <li>
              <button type="button" onClick={onReset} className={linkCls({ isActive: false }) + ' w-full'}>
                <RotateCcw size={17} aria-hidden="true" /> Reset demo data
              </button>
            </li>
            <li><Link to="/" className={linkCls({ isActive: false })}><Home size={17} aria-hidden="true" /> Back to NABAS home</Link></li>
          </ul>
        </div>
      </nav>

      <SidebarUserCard me={me} onLogout={onLogout} />
      <div className="border-t border-white/10 px-5 py-2 text-[11px] text-emerald-200/70">
        {SPS_VERSION} · {import.meta.env.MODE === 'production' ? 'demo' : `demo (${import.meta.env.MODE})`} · build {SPS_BUILD}
      </div>
    </aside>
  );
}
