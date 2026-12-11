import { LogOut } from 'lucide-react';
import { useStore } from '../store/StoreContext';
import { ROLE_LABEL } from '../lib/permissions';
import { fmtDateTime } from '../lib/utils';

/** Signed-in user: roles, this session's method, previous sign-in (FRD 5.2.3.2 BL15). */
export default function SidebarUserCard({ me, onLogout }) {
  const { db } = useStore();
  const prev = db.session?.previous;
  return (
    <section aria-label="Signed-in user" className="border-t border-white/10 px-4 py-3 text-xs">
      <div className="text-sm font-semibold text-white">{me.name}</div>
      <div className="text-emerald-200">
        {me.roles.map((r) => ROLE_LABEL[r]).join(' · ')}{me.tradeCleared && ' · Trade-cleared'}
      </div>
      <dl className="mt-2 space-y-0.5 text-emerald-100/80">
        <div><dt className="inline">Signed in with: </dt><dd className="inline">{db.session?.method}</dd></div>
        <div>
          <dt className="inline">Last sign-in: </dt>
          <dd className="inline">{prev?.at ? `${fmtDateTime(prev.at)} · ${prev.device}` : 'first sign-in'}</dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={onLogout}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-white/25 px-3 py-2 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        <LogOut size={16} aria-hidden="true" /> Logout
      </button>
    </section>
  );
}
