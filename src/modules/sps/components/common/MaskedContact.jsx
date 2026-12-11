import { Eye } from 'lucide-react';
import { maskEmail, maskPhone } from '../../lib/utils';

/** Email/contact shown masked until an authorised user reveals them (audited by the caller). */
export function MaskedContact({ user, revealed, canReveal, onReveal }) {
  return (
    <div className="text-xs">
      <div>{revealed ? user.email : maskEmail(user.email)}</div>
      <div>{revealed ? user.contact : maskPhone(user.contact)}</div>
      {!revealed && canReveal && (
        <button type="button" onClick={onReveal}
          aria-label={`Show full contact details for ${user.name} (this is logged)`}
          className="mt-0.5 inline-flex min-h-7 items-center gap-1 rounded px-1 text-emerald-800 hover:bg-emerald-50 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none">
          <Eye size={12} aria-hidden="true" /> Show
        </button>
      )}
    </div>
  );
}
