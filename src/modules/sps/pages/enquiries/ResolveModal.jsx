import { useState } from 'react';
import { Alert, Button, ConfirmDialog, Field, Modal, Select, Textarea } from '../../components/ui';
import { useAction } from '../../store/StoreContext';
import { resolveEnquiry } from '../../actions/followUps';
import { hasResponseSent } from '../../lib/enquiryRules';
import { label, options } from '../../lib/masters';

/** Explicit "Mark as Resolved" — needs Response sent OR closure reason, plus closure note (FRD 5.4.2 BL9).
 *  A summary is shown before the record is closed and archived (NFR 1.3.4d). */
export default function ResolveModal({ db, enquiry, onClose }) {
  const act = useAction();
  const responded = hasResponseSent(db, enquiry.id);
  const [f, setF] = useState({ closureReasonId: '', closureNote: '' });
  const [errors, setErrors] = useState({});
  const [reviewing, setReviewing] = useState(false);
  const followUps = db.followUps.filter((x) => x.enquiryId === enquiry.id && !x.supersededById).length;

  const review = () => {
    const e = {};
    if (!f.closureNote.trim()) e.closureNote = 'Closure note is required';
    if (!responded && !f.closureReasonId) e.closureReasonId = 'Select a closure reason, because no response has been recorded';
    setErrors(e);
    if (!Object.keys(e).length) setReviewing(true);
  };
  const submit = () => {
    const res = act(resolveEnquiry, [enquiry.id, f], 'Enquiry resolved → Closed and archived');
    if (res.ok) onClose();
    else { setReviewing(false); setErrors(res.error.fields || {}); }
  };

  if (reviewing) {
    return (
      <ConfirmDialog open title={`Close ${enquiry.ref}?`} confirmLabel="Close and archive"
        message="The full record (registration, follow-ups, documents) will be archived and become read-only. Reopening needs a justification and approval by a different Manager."
        rows={[
          ['Reference', enquiry.ref],
          ['Follow-ups recorded', String(followUps)],
          ['Response sent', responded ? 'Yes' : 'No — will appear in "Closures Without Response"'],
          ['Closure reason', f.closureReasonId ? label(db, f.closureReasonId) : 'Not needed'],
          ['Closure note', f.closureNote],
        ]}
        onConfirm={submit} onCancel={() => setReviewing(false)} />
    );
  }

  return (
    <Modal open onClose={onClose} title={`Mark ${enquiry.ref} as Resolved`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={review}>Review…</Button></>}>
      {responded
        ? <Alert tone="green">A “Response sent” follow-up exists. A closure reason is optional.</Alert>
        : <Alert tone="amber">No “Response sent” follow-up is recorded. Select a closure reason — this closure will appear in the monthly “Closures Without Response” review.</Alert>}
      <Field label="Closure Reason" required={!responded} error={errors.closureReasonId}>
        <Select options={options(db, 'closureReason')} value={f.closureReasonId} onChange={(e) => { setF({ ...f, closureReasonId: e.target.value }); setErrors({ ...errors, closureReasonId: undefined }); }} placeholder={responded ? 'None' : 'Select…'} />
      </Field>
      <Field label="Closure Note" required error={errors.closureNote}>
        <Textarea value={f.closureNote} onChange={(e) => { setF({ ...f, closureNote: e.target.value }); setErrors({ ...errors, closureNote: undefined }); }} />
      </Field>
    </Modal>
  );
}
