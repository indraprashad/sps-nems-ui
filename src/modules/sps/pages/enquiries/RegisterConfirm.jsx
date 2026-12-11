import { ConfirmDialog } from '../../components/ui';
import { label } from '../../lib/masters';
import { channelLabel, dateLabel } from '../../lib/enquiryRules';
import { fmtDate } from '../../lib/utils';

const clip = (s, n = 160) => (s && s.length > n ? `${s.slice(0, n)}…` : s);

/** Review step before "Register Enquiry" (NFR 1.3.4d): registration assigns a
 *  reference and Open status and cannot be undone, only edited as a new version. */
export default function RegisterConfirm({ db, form, open, onConfirm, onCancel }) {
  const files = (form.notificationFiles?.length || 0) + (form.supportingFiles?.length || 0);
  const rows = [
    ['Origin', label(db, form.originId)],
    ['Source', form.sourceId ? label(db, form.sourceId) : null],
    ['Entity', form.entity || null],
    ['Category', [label(db, form.categoryId), form.subcategoryId && label(db, form.subcategoryId)].filter(Boolean).join(' › ')],
    ['Related', label(db, form.relatedId)],
    ['Raising → Receiving', `${label(db, form.countryRaisingId) || '—'} → ${label(db, form.countryReceivingId) || '—'}`],
    [dateLabel(db, form), fmtDate(form.date)],
    [channelLabel(db, form), label(db, form.channelId)],
    ['Notification No.', form.notificationNo || null],
    ['Classification', label(db, form.classificationId)],
    ['Summary', clip(form.summary)],
    ['Attachments', files ? `${files} file${files > 1 ? 's' : ''}` : 'None'],
    ['Initial action', form.actionTypeId ? `${label(db, form.actionTypeId)} — becomes follow-up #1` : 'None (add later as a follow-up)'],
  ];
  return (
    <ConfirmDialog open={open} title="Review before registering" confirmLabel="Register enquiry"
      message="Please check these details. Registering assigns a reference number and Open status. After that, changes are saved as new versions with a reason."
      rows={rows} onConfirm={onConfirm} onCancel={onCancel} />
  );
}
