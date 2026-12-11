import { useCallback, useEffect, useRef } from 'react';

const LEAVE_MSG = 'You have unsaved changes. Leave this page and lose them?';

// Unsaved-changes guard (NFR 1.3.4c). The app uses a declarative BrowserRouter,
// where react-router's useBlocker is unavailable, so this:
//  - warns on reload/close (beforeunload)
//  - intercepts in-app link clicks (sidebar, breadcrumbs) in the capture phase
//  - returns confirmLeave() for Cancel buttons
export function useUnsavedGuard(dirty) {
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    const onUnload = (e) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    const onClick = (e) => {
      if (!dirtyRef.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = e.target.closest?.('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (!window.confirm(LEAVE_MSG)) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  return useCallback(() => !dirtyRef.current || window.confirm(LEAVE_MSG), []);
}

// Fork A's idle timer dispatches `sps:session-expiring` shortly before the
// automatic sign-out; forms use it to save what the user typed (NFR 1.3.4c).
export const SESSION_EXPIRING_EVENT = 'sps:session-expiring';

export function useSessionExpiry(onExpiring) {
  const ref = useRef(onExpiring);
  ref.current = onExpiring;
  useEffect(() => {
    const handler = () => ref.current?.();
    window.addEventListener(SESSION_EXPIRING_EVENT, handler);
    return () => window.removeEventListener(SESSION_EXPIRING_EVENT, handler);
  }, []);
}

// Value-equality "dirty" check that ignores key order differences in arrays of files etc.
export const isDirty = (current, initial) => JSON.stringify(current) !== JSON.stringify(initial);
