import { useMemo, useState } from 'react';
import { Save, Send, Trash2 } from 'lucide-react';
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '../../components/ui';
import FileInput from '../../components/FileInput';
import { useAction, useStore } from '../../store/StoreContext';
import { addFollowUp, correctFollowUp } from '../../actions/followUps';
import { discardFollowUpDraft, myFollowUpDraft, saveFollowUpDraft } from '../../actions/followUpDrafts';
import { useSessionExpiry, useUnsavedGuard, isDirty } from '../../components/common/useFormSafety';
import { label } from '../../lib/masters';
import { fmtDateTime, today } from '../../lib/utils';
import ActionFields from './ActionFields';

const BLANK = { actionTypeId: '', actionById: '', competentAuthorityId: '', date: '', summary: '', linkedToId: '', files: [] };

// Checked as the user types (NFR 1.3.4a); required fields are checked on submit.
const liveErrors = (f) => ({
  ...(f.date && f.date > today() ? { date: 'Date cannot be in the future' } : {}),
  ...(f.summary && f.summary.trim().length < 5 ? { summary: 'Add a little more detail (at least 5 characters)' } : {}),
});

/** Add follow-up (with Save as Draft), or record a correction of an existing one (never edits in place). */
export default function FollowUpModal({ db, enquiry, correcting, onClose }) {
  const act = useAction();
  const { me } = useStore();
  const draft = correcting ? null : myFollowUpDraft(db, me, enquiry.id);
  const init = useMemo(() => (correcting
    ? { actionTypeId: correcting.actionTypeId, actionById: correcting.actionById, competentAuthorityId: correcting.competentAuthorityId, date: correcting.date, summary: correcting.summary, linkedToId: correcting.linkedToId || '', files: [] }
    : { ...BLANK, ...(draft?.data ?? {}) }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [f, setF] = useState(init);
  const [saved, setSaved] = useState(init);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const others = db.followUps.filter((x) => x.enquiryId === enquiry.id && !x.supersededById && x.id !== correcting?.id);
  const dirty = isDirty(f, saved) || !!reason;
  const confirmLeave = useUnsavedGuard(dirty);

  const change = (next) => {
    setErrors(Object.fromEntries(Object.entries(errors).filter(([k]) => next[k] === f[k])));
    setF(next);
  };
  const shown = { ...errors, ...liveErrors(f) };

  const submit = () => {
    const res = correcting
      ? act(correctFollowUp, [correcting.id, f, reason], 'Correction recorded; original kept visible')
      : act(addFollowUp, [enquiry.id, f], 'Follow-up recorded — enquiry stays Open');
    if (res.ok) { setSaved(f); onClose(); } else setErrors(res.error.fields || {});
  };
  const saveDraft = (auto = false) => {
    const res = act(saveFollowUpDraft, [enquiry.id, f, auto], auto ? 'Your follow-up was saved as a draft before sign-out' : 'Follow-up saved as draft — not yet part of the history');
    if (res.ok) setSaved(f);
    return res.ok;
  };
  const discard = () => {
    if (!window.confirm('Discard this follow-up draft?')) return;
    if (act(discardFollowUpDraft, [enquiry.id], 'Draft discarded').ok) { setSaved(f); onClose(); }
  };
  const cancel = () => { if (confirmLeave()) onClose(); };

  useSessionExpiry(() => { if (!correcting && dirty) saveDraft(true); });

  return (
    <Modal open wide onClose={cancel} title={correcting ? `Correct ${correcting.fuNo}` : `Add follow-up — ${enquiry.ref}`}
      footer={<>
        <Button variant="secondary" onClick={cancel}>Cancel</Button>
        {draft && <Button variant="ghost" icon={Trash2} onClick={discard}>Discard draft</Button>}
        {!correcting && <Button variant="secondary" icon={Save} onClick={() => saveDraft(false)}>Save as Draft</Button>}
        <Button icon={Send} onClick={submit}>{correcting ? 'Save correction' : 'Submit'}</Button>
      </>}>
      {draft && <Alert tone="blue">Resuming your draft saved {fmtDateTime(draft.savedAt)}. Drafts are private to you and are not part of the follow-up history until submitted.</Alert>}
      <div className="grid gap-3 text-xs text-slate-700 sm:grid-cols-2">
        <Field label="Reference No. (link)"><Input value={enquiry.ref} disabled /></Field>
        <Field label="Notification No. (not used for linking)"><Input value={enquiry.notificationNo || '—'} disabled /></Field>
      </div>
      {correcting && <Alert tone="amber">Saved follow-ups cannot be edited. This creates a new version that refers to {correcting.fuNo}; both remain visible.</Alert>}
      <ActionFields db={db} value={f} onChange={change} errors={shown} required
        keys={{ date: 'date', summary: 'summary' }} />
      <Field label="Relates to earlier follow-up" hint="Shows which response or action this communication follows">
        <Select options={others.map((x) => ({ value: x.id, label: `${x.fuNo} — ${label(db, x.actionTypeId)} (${x.date})` }))}
          value={f.linkedToId} onChange={(e) => change({ ...f, linkedToId: e.target.value })} placeholder="No link" />
      </Field>
      <Field label="Supporting document(s)"><FileInput files={f.files} onChange={(v) => change({ ...f, files: v })} /></Field>
      {correcting && (
        <Field label="Reason for correction" required error={errors.reason}>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      )}
    </Modal>
  );
}
