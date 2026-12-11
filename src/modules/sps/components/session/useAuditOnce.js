import { useEffect, useRef } from 'react';
import { useStore } from '../../store/StoreContext';

/**
 * Runs an audit action once per `key` (e.g. `${userId}:${recordId}`); pass null to skip.
 * Keyed on a string, not on objects, so the store update the audit itself causes
 * doesn't trigger another entry.
 */
export default function useAuditOnce(key, action, ...args) {
  const { run } = useStore();
  const done = useRef(null);
  useEffect(() => {
    if (!key || done.current === key) return;
    done.current = key;
    try { run(action, ...args); } catch { /* audit is best effort */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
