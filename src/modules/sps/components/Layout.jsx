import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Menu, ShieldCheck } from 'lucide-react';
import { useStore } from '../store/StoreContext';
import { logout } from '../actions/auth';
import { spsPath } from '../lib/spsPath';
import LayoutSidebar from './LayoutSidebar';
import { setLoginNotice } from './session/device';

/** SPS-NEMS application frame: own sidebar, mobile top bar, main landmark. */
export default function Layout() {
  const { db, me, run, reset } = useStore();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const pendingReopen = db.reopenRequests.filter((r) => r.status === 'PENDING' && r.requestedBy !== me.id).length;

  const doLogout = () => {
    run(logout, 'User logout');
    setLoginNotice('You have signed out of SPS-NEMS.');
    nav(spsPath('/login'), { replace: true });
  };

  const doReset = () => {
    if (!window.confirm('Reset all SPS-NEMS demo data to the initial sample set? You will be signed out.')) return;
    reset();
    nav(spsPath('/login'), { replace: true });
  };

  return (
    <div className="sps-module flex min-h-screen bg-[#FBFAF6]">
      <a href="#sps-main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow">
        Skip to main content
      </a>
      {open && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
      <LayoutSidebar me={me} pendingReopen={pendingReopen} open={open}
        onClose={() => setOpen(false)} onLogout={doLogout} onReset={doReset} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white px-3 py-2 md:hidden">
          <button type="button" className="rounded p-1.5 hover:bg-slate-100" onClick={() => setOpen(true)}
            aria-label="Open menu" aria-controls="sps-sidebar" aria-expanded={open}>
            <Menu size={20} />
          </button>
          <Link to={spsPath('/')} className="flex items-center gap-1.5 text-sm font-bold text-[#10463A]">
            <ShieldCheck size={16} aria-hidden="true" /> SPS-NEMS
          </Link>
          <span className="ml-auto truncate text-xs text-slate-500">{me.name}</span>
        </header>
        <main id="sps-main" tabIndex={-1} className="min-w-0 flex-1 p-3 outline-none sm:p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
