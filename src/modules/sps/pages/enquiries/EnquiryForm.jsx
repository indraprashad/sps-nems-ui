import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, Send } from 'lucide-react';
import { useStore, useAction } from '../../store/StoreContext';
import { emptyEnquiry, registerEnquiry, saveDraft, updateRegistered } from '../../actions/enquiries';
import { Alert, Breadcrumbs, Button, Card, Field, Modal, PageHeader, Textarea } from '../../components/ui';
import FileInput from '../../components/FileInput';
import useStepUp from '../../components/useStepUp';
import { canSeeEnquiry } from '../../lib/permissions';
import { daysSince, fmtDateTime } from '../../lib/utils';
import EnquiryFields from './EnquiryFields';
import ActionFields from './ActionFields';
import RegisterConfirm from './RegisterConfirm';
import { liveEnquiryErrors, useEnquiryFormSafety } from './useEnquiryFormSafety';
import { spsPath } from '../../lib/spsPath';

export default function EnquiryForm() {
  const { id } = useParams();
  const { db, me } = useStore();
  const act = useAction();
  const nav = useNavigate();
  const existing = id ? db.enquiries.find((e) => e.id === id) : null;
  const [form, setFormRaw] = useState(() => (existing ? structuredClone(existing) : emptyEnquiry(db)));
  const [errors, setErrors] = useState({});
  const [reasonOpen, setReasonOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [stepUpModal, requireStepUp] = useStepUp();
  const isDraft = !existing || existing.status === 'DRAFT';
  const safety = useEnquiryFormSafety({ existing, form, setForm: setFormRaw, isDraft, act, nav });

  if (id && (!existing || !canSeeEnquiry(db, me, existing))) return <Alert tone="red">Enquiry not found or not accessible.</Alert>;
  if (existing?.status === 'CLOSED') return <Alert tone="amber">Closed and archived records are read-only until a reopening is approved.</Alert>;

  // Clear a field's server error as soon as the user changes it.
  const setForm = (next) => {
    setErrors((errs) => Object.fromEntries(Object.entries(errs).filter(([k]) => next[k] === form[k])));
    setFormRaw(next);
  };
  const shown = { ...errors, ...liveEnquiryErrors(form) };
  const handle = (res) => { if (!res.ok) setErrors(res.error.fields || {}); return res.ok; };

  const onDraft = () => {
    const res = act(saveDraft, [existing?.id, form], 'Draft saved — not yet registered');
    if (handle(res)) { safety.markSaved(); if (!existing) nav(spsPath(`/enquiries/${res.result}/edit`), { replace: true }); }
  };
  const onRegister = () => {
    setConfirmOpen(false);
    const res = act(registerEnquiry, [existing?.id, form], 'Enquiry registered with status Open');
    if (handle(res)) { safety.markSaved(); nav(spsPath(`/enquiries/${res.result}`)); }
  };
  const onUpdate = () => {
    const doIt = () => {
      const res = act(updateRegistered, [existing.id, form, reason], 'Changes saved as a new version');
      if (handle(res)) { safety.markSaved(); nav(spsPath(`/enquiries/${existing.id}`)); }
      else if (res.error.fields?.reason) setReasonOpen(true);
    };
    setReasonOpen(false);
    if (existing.reopenCount > 0) requireStepUp('edit a record after closure', doIt);
    else doIt();
  };
  const errCount = Object.keys(shown).length;
  const title = !existing ? 'Register SPS Enquiry' : isDraft ? 'Continue draft' : `Edit ${existing.ref}`;

  return (
    <div className="max-w-5xl">
      <PageHeader title={title}
        breadcrumbs={<Breadcrumbs items={[{ label: 'Enquiry Register', to: '/enquiries' }, ...(existing?.ref ? [{ label: existing.ref, to: `/enquiries/${existing.id}` }] : []), { label: existing && !isDraft ? 'Edit' : title }]} />}
        subtitle={isDraft ? 'Fields change with the selected origin. Reference number and Open status are assigned on registration.'
          : 'Changes are saved as a new version with a mandatory reason; earlier values remain visible.'} />
      {safety.restoreBanner}
      {existing?.status === 'DRAFT' && (
        <Alert className="mb-4" tone={daysSince(existing.receivedAt) >= db.settings.draftHighlightDays ? 'amber' : 'blue'}>
          Draft — system receipt time {fmtDateTime(existing.receivedAt)} ({daysSince(existing.receivedAt)} days ago). Drafts are visible to all Focal users and the Manager.
        </Alert>
      )}
      {errCount > 0 && <Alert tone="red" className="mb-4">Please fix {errCount} highlighted field{errCount > 1 ? 's' : ''}.</Alert>}

      <Card className="mb-4"><EnquiryFields db={db} form={form} setForm={setForm} errors={shown} /></Card>

      <Card className="mb-4" title="Attachments">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Notification file(s)"><FileInput files={form.notificationFiles} onChange={(v) => setForm({ ...form, notificationFiles: v })} /></Field>
          <Field label="Supporting document(s)" hint={isDraft ? 'Also attached to follow-up #1 if you record an initial action' : null}>
            <FileInput files={form.supportingFiles} onChange={(v) => setForm({ ...form, supportingFiles: v })} />
          </Field>
        </div>
      </Card>

      {isDraft && (
        <Card className="mb-4" title="Action taken (optional — can be added later as a follow-up)">
          <ActionFields db={db} value={form} onChange={setForm} errors={shown} />
          <p className="mt-2 text-xs text-slate-600">If recorded, this becomes follow-up #1 with the same attribution rules as later follow-ups.</p>
        </Card>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={safety.cancel}>Cancel</Button>
        {isDraft ? (
          <>
            <Button variant="secondary" icon={Save} onClick={onDraft}>Save as Draft</Button>
            <Button icon={Send} onClick={() => setConfirmOpen(true)}>Register Enquiry…</Button>
          </>
        ) : (
          <Button icon={Save} onClick={() => setReasonOpen(true)}>Save changes…</Button>
        )}
      </div>

      <RegisterConfirm db={db} form={form} open={confirmOpen} onConfirm={onRegister} onCancel={() => setConfirmOpen(false)} />
      <Modal open={reasonOpen} onClose={() => setReasonOpen(false)} title="Reason for change"
        footer={<><Button variant="secondary" onClick={() => setReasonOpen(false)}>Cancel</Button><Button onClick={onUpdate} disabled={!reason.trim()}>Save new version</Button></>}>
        <Field label="Reason" required hint="Stored with the version; before/after values are logged.">
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
        </Field>
      </Modal>
      {stepUpModal}
    </div>
  );
}
