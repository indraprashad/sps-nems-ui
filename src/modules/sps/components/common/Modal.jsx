import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cls } from '../../lib/utils';

// Open dialogs, innermost last: only the top one handles Esc/Tab, so a
// confirmation opened from inside another modal closes on its own.
const stack = [];

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// Accessible dialog (WCAG 2.2): role=dialog, aria-modal, labelled by its title,
// focus moved in and trapped, Esc closes, focus returned to the opener.
export function Modal({ open, onClose, title, children, footer, wide }) {
  const titleId = useId();
  const boxRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const token = {};
    stack.push(token);
    const box = boxRef.current;
    const first = box?.querySelector('[autofocus]') ?? box?.querySelector(FOCUSABLE);
    (first ?? box)?.focus();
    const onKey = (e) => {
      if (stack[stack.length - 1] !== token) return;
      if (e.key === 'Escape') { e.stopPropagation(); onCloseRef.current?.(); return; }
      if (e.key !== 'Tab' || !box) return;
      const items = [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) { e.preventDefault(); return; }
      const [a, z] = [items[0], items[items.length - 1]];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      stack.splice(stack.indexOf(token), 1);
      if (opener && typeof opener.focus === 'function') opener.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div ref={boxRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className={cls('mt-8 w-full rounded-lg bg-white shadow-xl focus:outline-none', wide ? 'max-w-3xl' : 'max-w-lg')}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <h2 id={titleId} className="font-semibold text-slate-800">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-600 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-4 px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

// Confirm-with-summary dialog for hard-to-undo actions (NFR 1.3.4d).
// rows: [[label, value], ...]
export function ConfirmDialog({ open, title, message, rows = [], confirmLabel = 'Confirm', tone = 'primary', onConfirm, onCancel, children }) {
  const BTN = tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-700 hover:bg-emerald-800';
  return (
    <Modal open={open} onClose={onCancel} title={title}
      footer={<>
        <button type="button" onClick={onCancel} className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none">Go back</button>
        <button type="button" onClick={onConfirm} className={cls('inline-flex h-9 items-center rounded-md px-3.5 text-sm font-medium text-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-600 focus-visible:outline-none', BTN)}>{confirmLabel}</button>
      </>}>
      {message && <p className="text-sm text-slate-700">{message}</p>}
      {rows.length > 0 && (
        <dl className="divide-y divide-slate-100 rounded-md border border-slate-200 text-sm">
          {rows.filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => (
            <div key={k} className="grid grid-cols-3 gap-2 px-3 py-1.5">
              <dt className="text-slate-600">{k}</dt><dd className="col-span-2 break-words text-slate-900">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </Modal>
  );
}
