import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { can } from '../../lib/permissions';
import { audit } from '../../lib/audit';
import { spsPath } from '../../lib/spsPath';

const logDenied = (db, actor, path, perm) => audit(db, actor, 'ACCESS_DENIED', 'page', `${path} (needs ${perm})`);

/** Per-page permission check; denied attempts are written to the audit trail. */
export default function RouteGuard({ perm, children }) {
  const { me, run } = useStore();
  const { pathname } = useLocation();
  const denied = !!perm && !can(me, perm);

  useEffect(() => {
    if (denied && me) {
      try { run(logDenied, pathname, perm); } catch { /* audit is best effort */ }
    }
  }, [denied, me, pathname, perm, run]);

  if (!me) return null;
  if (denied) {
    return (
      <div role="alert" className="mx-auto mt-10 max-w-lg rounded-xl border border-amber-200 bg-white p-6 text-center">
        <ShieldAlert className="mx-auto mb-2 text-amber-600" aria-hidden="true" />
        <h1 className="text-base font-semibold text-slate-800">You don&rsquo;t have access to this page</h1>
        <p className="mt-1 text-sm text-slate-600">Your SPS-NEMS role does not include this function. The attempt has been recorded in the audit trail.</p>
        <Link to={spsPath('/')} className="mt-4 inline-block text-sm font-medium text-emerald-700 hover:underline">Go to the dashboard</Link>
      </div>
    );
  }
  return children;
}
