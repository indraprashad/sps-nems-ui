import { useCallback, useEffect } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../../store/StoreContext';
import { logout, sessionPolicy, sessionProblem } from '../../actions/auth';
import { spsPath } from '../../lib/spsPath';
import { setLoginNotice } from './device';
import useSessionTimers from './useSessionTimers';
import SessionTimeoutModal from './SessionTimeoutModal';

/** Lets forms save what the user typed before an automatic sign-out. */
export const SESSION_EXPIRING_EVENT = 'sps:session-expiring';

/**
 * Gate for every signed-in SPS page. Re-checks the session on each navigation
 * (user still exists, ACTIVE, has roles, within the absolute lifetime) and
 * runs the idle / absolute timers (FRD 5.2.3.2 BL19).
 */
export default function RequireSession({ children }) {
  const { db, me, run } = useStore();
  const nav = useNavigate();
  const location = useLocation();
  const { idleMinutes } = sessionPolicy(db);
  const problem = db.session ? sessionProblem(db, me) : null;

  const endSession = useCallback((reason, event, notice) => {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRING_EVENT, { detail: { reason } }));
    try { run(logout, reason, event); } catch { /* already signed out */ }
    if (notice) setLoginNotice(notice);
    nav(spsPath('/login'), { replace: true });
  }, [run, nav]);

  // Status / role / lifetime re-check on every navigation and data change.
  useEffect(() => {
    if (problem) endSession(problem, 'SESSION_ENDED', problem);
  }, [problem, location.pathname, endSession]);

  const onExpire = useCallback((kind) => {
    if (kind === 'absolute') {
      endSession('Absolute session lifetime reached', 'SESSION_TIMEOUT', 'Your session reached its maximum length. Please sign in again.');
    } else {
      endSession('Idle session timeout', 'SESSION_TIMEOUT', `You were signed out after ${idleMinutes} minutes of inactivity. Unsaved form data was kept as a draft.`);
    }
  }, [endSession, idleMinutes]);

  const { secondsLeft, stay } = useSessionTimers({
    idleMinutes, expiresAt: db.session?.expiresAt, onExpire,
  });

  if (!db.session) return <Navigate to={spsPath('/login')} replace state={{ from: location.pathname }} />;
  if (problem || !me) return null;

  return (
    <>
      {children}
      <SessionTimeoutModal secondsLeft={secondsLeft} idleMinutes={idleMinutes} onStay={stay}
        onSignOut={() => endSession('User logout (from timeout warning)', 'LOGOUT')} />
    </>
  );
}
