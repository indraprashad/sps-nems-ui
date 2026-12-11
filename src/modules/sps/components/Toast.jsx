import { createContext, useCallback, useContext, useState } from 'react';
import { X } from 'lucide-react';
import { cls } from '../lib/utils';

const Ctx = createContext(() => {});
const TONE = {
  green: 'bg-emerald-800',
  red: 'bg-red-700',
  amber: 'bg-amber-800',
  blue: 'bg-slate-800',
};

// Toasts are announced by screen readers: errors assertively, the rest politely.
// Width fits a 320px screen (no horizontal scroll).
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const dismiss = useCallback((id) => setItems((x) => x.filter((i) => i.id !== id)), []);
  const push = useCallback((msg, tone = 'blue') => {
    const id = Math.random();
    setItems((x) => [...x, { id, msg, tone }]);
    setTimeout(() => dismiss(id), tone === 'red' ? 8000 : 5000);
  }, [dismiss]);
  const render = (list) => list.map((t) => (
    <div key={t.id} className={cls('flex items-start gap-2 rounded-md px-4 py-3 text-sm text-white shadow-lg', TONE[t.tone])}>
      <span className="flex-1">{t.msg}</span>
      <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss notification"
        className="-m-1 inline-flex h-7 w-7 items-center justify-center rounded hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none">
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  ));
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="no-print fixed right-4 bottom-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
        <div role="alert" aria-live="assertive" className="flex flex-col gap-2">{render(items.filter((t) => t.tone === 'red'))}</div>
        <div role="status" aria-live="polite" className="flex flex-col gap-2">{render(items.filter((t) => t.tone !== 'red'))}</div>
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
