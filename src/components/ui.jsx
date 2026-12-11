import { useEffect, useId, useRef, Children, cloneElement, isValidElement } from 'react';
import { X, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Inp = ({ className = '', ...props }) => (
  <input
    className={`w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-ink placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-forest-2/30 focus:border-forest-2 transition disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50 ${className}`}
    {...props}
  />
);

export const Sel = ({ value, onChange, children, className = '', disabled, ...props }) => (
  <div className={`relative inline-flex ${className}`}>
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      disabled={disabled}
      className="w-full appearance-none border border-gray-200 rounded-lg pl-3 pr-7 py-2 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-forest-2/30 focus:border-forest-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
      {...props}
    >
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
  </div>
);

export const Spinner = () => (
  <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
);

export const Sk = ({ className = '' }) => (
  <div className={`bg-gray-200 animate-pulse rounded ${className}`} />
);

export const Btn = ({ children, variant = 'primary', className = '', loading = false, ...props }) => {
  const v = {
    primary: 'bg-forest-2 text-white hover:bg-ink',
    outline: 'border border-gray-300 text-ink bg-white hover:bg-gray-50',
    danger: 'border border-red-200 text-red-600 bg-white hover:bg-red-50',
    success: 'border border-emerald-200 text-emerald-700 bg-white hover:bg-emerald-50',
  };
  return (
    <button
      {...props}
      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150 flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed ${v[variant]} ${className}`}
      disabled={loading || props.disabled}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
};

export const DisplayField = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">{label}</p>
    <div className="text-sm font-medium text-ink">{value ?? '—'}</div>
  </div>
);

export const Field = ({ label, required, children }) => {
  const generatedId = useId();
  const childArray = Children.toArray(children);
  const [firstChild, ...restChildren] = childArray;
  const hasInputChild = isValidElement(firstChild);
  const inputId = hasInputChild ? (firstChild.props.id ?? generatedId) : undefined;

  return (
    <div>
      <label htmlFor={inputId} className="block text-xs font-semibold text-gray-500 mb-1">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {hasInputChild ? cloneElement(firstChild, { id: inputId }) : firstChild}
      {restChildren}
    </div>
  );
};

const MODAL_Z_TIERS = {
  default: { backdrop: 'z-50', modal: 'z-50' },
  top: { backdrop: 'z-[9998]', modal: 'z-[9999]' },
};

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const Modal = ({
  open, onClose, title, subtitle, headerIcon, children, footer, size = 'md',
  scrollBody = false, preventBackdropClose = false, showCloseButton = true, zIndexTier = 'default',
}) => {
  const maxWidth = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl', '2xl': 'max-w-2xl' }[size] ?? 'max-w-md';
  const z = MODAL_Z_TIERS[zIndexTier] ?? MODAL_Z_TIERS.default;
  const containerRef = useRef(null);
  const titleId = useId();

  const onCloseRef = useRef(onClose);
  const preventBackdropCloseRef = useRef(preventBackdropClose);
  onCloseRef.current = onClose;
  preventBackdropCloseRef.current = preventBackdropClose;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement;
    const container = containerRef.current;
    const focusables = container?.querySelectorAll(FOCUSABLE_SELECTOR);
    (focusables?.[0] ?? container)?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (!preventBackdropCloseRef.current) onCloseRef.current?.();
        return;
      }
      if (e.key !== 'Tab') return;
      const nodes = Array.from(container?.querySelectorAll(FOCUSABLE_SELECTOR) ?? []);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className={`fixed inset-0 ${z.backdrop} bg-black/40 backdrop-blur-sm`}
            onClick={preventBackdropClose ? undefined : onClose}
          />
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.18 }}
            className={`fixed inset-0 ${z.modal} flex items-center justify-center p-4 pointer-events-none`}
          >
            {/* Sonar S6819/S1082/S6847: kept as a div with role="dialog" rather than the
                native <dialog> element — this modal already implements its own focus trap,
                backdrop, and enter/exit animation (via framer-motion) that native <dialog>
                open/showModal semantics would conflict with. The onClick below only stops
                propagation to the backdrop's close handler (it triggers no action of its
                own), so adding a keyboard handler here would not be meaningful. */}
            <div
              ref={containerRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              className={`bg-white rounded-2xl shadow-2xl w-full ${maxWidth} pointer-events-auto max-h-[90vh] ${scrollBody ? 'flex flex-col' : 'overflow-y-auto'}`}
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  {headerIcon}
                  <div className="min-w-0">
                    <h3 id={titleId} className="text-lg font-bold text-ink">{title}</h3>
                    {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
                  </div>
                </div>
                {showCloseButton && (
                  <button onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-600 transition shrink-0">
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
              {children && (
                <div className={`px-6 py-4 space-y-3 ${scrollBody ? 'flex-1 overflow-y-auto' : ''}`}>{children}</div>
              )}
              {footer && (
                <div className="px-6 pb-5 pt-2 border-t border-gray-100 flex flex-wrap gap-2 justify-between shrink-0">
                  {footer}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export const StatusPill = ({ label, color = '#6b7280', className = '' }) => (
  <span
    className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${className}`}
    style={{ background: `${color}18`, color }}
  >
    {label ?? '—'}
  </span>
);
