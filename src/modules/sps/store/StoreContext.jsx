import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { buildSeed } from '../data/seed';
import { migrateDb } from '../data/migrate';
import { jobsDue, runScheduledJobs } from '../lib/scheduler';
import { useToast } from '../components/Toast';

const KEY = 'sps-nems-demo-v1';
const Ctx = createContext(null);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrateDb(JSON.parse(raw));
  } catch {
    /* fall through to seed */
  }
  return buildSeed();
}

/**
 * Whole "database" lives in one object persisted to localStorage.
 * Actions are pure-ish functions `(draft, actor, ...args)` that mutate a clone
 * and may throw — on throw nothing is committed (acts like a server transaction).
 */
export function StoreProvider({ children }) {
  const [db, setDb] = useState(load);
  const ref = useRef(db);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      /* storage full / blocked — demo keeps working in memory */
    }
  }, [db]);

  const run = useCallback((action, ...args) => {
    const draft = structuredClone(ref.current);
    const actor = draft.users.find((u) => u.id === draft.session?.userId) || null;
    try {
      const result = action(draft, actor, ...args);
      ref.current = draft;
      setDb(draft);
      return result;
    } catch (e) {
      if (e?.commit) {
        ref.current = draft;
        setDb(draft);
      }
      throw e;
    }
  }, []);

  // Background jobs (lib/scheduler): catch up on open, then check every minute.
  useEffect(() => {
    const tick = () => {
      if (!jobsDue(ref.current)) return;
      try { run((d) => runScheduledJobs(d)); } catch { /* a failed job retries on the next tick */ }
    };
    tick();
    const t = setInterval(tick, 60000);
    return () => clearInterval(t);
  }, [run]);

  const reset = useCallback(() => {
    const s = buildSeed();
    ref.current = s;
    setDb(s);
  }, []);

  const me = db.users.find((u) => u.id === db.session?.userId) || null;
  return <Ctx.Provider value={{ db, me, run, reset }}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

/** Runs an action, shows errors as toasts. Returns `{ ok, result, error }`. */
export function useAction() {
  const { run } = useStore();
  const toast = useToast();
  return useCallback(
    (action, args = [], successMsg) => {
      try {
        const result = run(action, ...args);
        if (successMsg) toast(successMsg, 'green');
        return { ok: true, result };
      } catch (error) {
        toast(error.message || 'Something went wrong', 'red');
        return { ok: false, error };
      }
    },
    [run, toast],
  );
}
