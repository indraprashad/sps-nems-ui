import { Children, cloneElement, isValidElement, useId } from 'react';
import { cls } from '../lib/utils';

export { Modal, ConfirmDialog } from './common/Modal';
export { Table, Tabs } from './common/Table';
export { Breadcrumbs } from './common/Breadcrumbs';

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1';
const BTN = {
  primary: 'bg-emerald-700 text-white hover:bg-emerald-800',
  secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  ghost: 'text-slate-700 hover:bg-slate-100',
};

// Small buttons are at least 32px tall (WCAG 2.2 target size, 2.5.8).
export function Button({ variant = 'primary', size = 'md', className, icon: Icon, children, type = 'button', ...p }) {
  return (
    <button
      type={type}
      className={cls(
        'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'min-h-8 px-2.5 py-1 text-xs' : 'min-h-9 px-3.5 py-2 text-sm',
        FOCUS, BTN[variant], className,
      )}
      {...p}
    >
      {Icon && <Icon size={size === 'sm' ? 14 : 16} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Card({ className, title, actions, children, bodyClass = 'p-4' }) {
  return (
    <section className={cls('rounded-lg border border-slate-200 bg-white', className)} aria-label={typeof title === 'string' ? title : undefined}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

const WIREABLE = ['input', 'select', 'textarea'];

// Wires the hint/error text to the control with aria-describedby and marks
// invalid controls with aria-invalid, so screen readers announce both.
export function Field({ label, required, error, hint, children, className }) {
  const id = useId();
  const msgId = `${id}-msg`;
  const hasMsg = !!(error || hint);
  let wired = false;
  const kids = Children.map(children, (c) => {
    if (wired || !isValidElement(c) || (typeof c.type === 'string' && !WIREABLE.includes(c.type))) return c;
    wired = true;
    return cloneElement(c, {
      'aria-describedby': hasMsg ? cls(c.props['aria-describedby'], msgId) : c.props['aria-describedby'],
      'aria-invalid': error ? true : c.props['aria-invalid'],
      'aria-required': required || c.props['aria-required'],
    });
  });
  return (
    <label className={cls('block', className)}>
      {label && (
        <span className="mb-1 block text-xs font-medium text-slate-700">
          {label} {required && <span className="text-red-700" aria-hidden="true">*</span>}
          {required && <span className="sr-only"> (required)</span>}
        </span>
      )}
      {kids}
      {error ? <span id={msgId} role="alert" className="mt-1 block text-xs text-red-700">{error}</span>
        : hint ? <span id={msgId} className="mt-1 block text-xs text-slate-600">{hint}</span> : null}
    </label>
  );
}

const inputCls = 'w-full min-h-9 rounded-md border border-slate-400 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600 aria-[invalid=true]:border-red-600 disabled:bg-slate-100 disabled:text-slate-600';

export const Input = ({ className, ...p }) => <input className={cls(inputCls, className)} {...p} />;
export const Textarea = ({ className, ...p }) => <textarea rows={3} className={cls(inputCls, className)} {...p} />;

export function Select({ options = [], placeholder = 'Select…', className, ...p }) {
  return (
    <select className={cls(inputCls, className)} {...p}>
      {placeholder !== null && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

const TONES = {
  gray: 'bg-slate-100 text-slate-800', green: 'bg-emerald-100 text-emerald-900', amber: 'bg-amber-100 text-amber-900',
  red: 'bg-red-100 text-red-800', blue: 'bg-sky-100 text-sky-900', violet: 'bg-violet-100 text-violet-900',
};
export const Badge = ({ tone = 'gray', children }) => (
  <span className={cls('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap', TONES[tone])}>{children}</span>
);

const ALERT = {
  blue: 'border-sky-200 bg-sky-50 text-sky-900', amber: 'border-amber-200 bg-amber-50 text-amber-900',
  red: 'border-red-200 bg-red-50 text-red-800', green: 'border-emerald-200 bg-emerald-50 text-emerald-900',
};
export const Alert = ({ tone = 'blue', className, children }) => (
  <div role={tone === 'red' ? 'alert' : 'status'} className={cls('rounded-md border px-3 py-2 text-sm', ALERT[tone], className)}>{children}</div>
);

export function PageHeader({ title, subtitle, actions, breadcrumbs }) {
  return (
    <div className="mb-5">
      {breadcrumbs}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}
