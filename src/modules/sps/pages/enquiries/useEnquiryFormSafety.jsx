import { useState } from 'react';
import { saveDraft } from '../../actions/enquiries';
import { Alert, Button } from '../../components/ui';
import { isDirty, useSessionExpiry, useUnsavedGuard } from '../../components/common/useFormSafety';
import { fmtDateTime, today } from '../../lib/utils';

// Inline checks while typing (NFR 1.3.4a). Required-field checks run on submit.
export const liveEnquiryErrors = (form) => ({
  ...(form.date && form.date > today() ? { date: 'Date cannot be in the future' } : {}),
  ...(form.actionDate && form.actionDate > today() ? { actionDate: 'Date cannot be in the future' } : {}),
  ...(form.entity && form.entity.trim().length < 2 ? { entity: 'Enter the full name of the organisation or person' } : {}),
});

const keyFor = (existing) => `sps-unsaved-enquiry-${existing?.id ?? 'new'}`;
const readSnap = (key) => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
const writeSnap = (key, v) => { try { if (v) localStorage.setItem(key, JSON.stringify(v)); else localStorage.removeItem(key); } catch { /* storage blocked */ } };

/**
 * Keeps what the user typed safe (NFR 1.3.4c):
 *  - warns before leaving with unsaved changes
 *  - on `sps:session-expiring`, a draft is saved as a real draft; edits to a
 *    registered enquiry (which can't be drafts) are kept locally and offered
 *    back as "Restore" the next time the form opens.
 */
export function useEnquiryFormSafety({ existing, form, setForm, isDraft, act, nav }) {
  const key = keyFor(existing);
  const [baseline, setBaseline] = useState(form);
  const [snap, setSnap] = useState(() => readSnap(key));
  const dirty = isDirty(form, baseline);
  const confirmLeave = useUnsavedGuard(dirty);

  const markSaved = () => { setBaseline(form); writeSnap(key, null); setSnap(null); };
  const cancel = () => { if (confirmLeave()) { writeSnap(key, null); nav(-1); } };

  useSessionExpiry(() => {
    if (!dirty) return;
    if (isDraft && form.originId) {
      const res = act(saveDraft, [existing?.id, form], 'Your enquiry was saved as a draft before sign-out');
      if (res.ok) { setBaseline(form); return; }
    }
    writeSnap(key, { form, at: new Date().toISOString() });
  });

  const restoreBanner = snap?.form ? (
    <Alert tone="amber" className="mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>You have unsaved changes from {fmtDateTime(snap.at)} (kept when your session ended).</span>
        <span className="flex gap-2">
          <Button size="sm" onClick={() => { setForm(snap.form); writeSnap(key, null); setSnap(null); }}>Restore changes</Button>
          <Button size="sm" variant="secondary" onClick={() => { writeSnap(key, null); setSnap(null); }}>Discard</Button>
        </span>
      </div>
    </Alert>
  ) : null;

  return { dirty, markSaved, cancel, restoreBanner };
}
