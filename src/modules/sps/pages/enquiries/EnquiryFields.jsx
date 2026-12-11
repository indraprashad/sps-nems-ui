import { Alert, Field, Input, Select, Textarea } from '../../components/ui';
import { codeOf, options } from '../../lib/masters';
import { applyAutoCountries, channelLabel, dateLabel, lockedCountry, originCode } from '../../lib/enquiryRules';
import { today, validateWtoSymbol } from '../../lib/utils';
import WtoCheck from './WtoCheck';

/** Origin-driven dynamic fields (FRD 5.3.3, 5.3.4 BR-2 BL1–BL11). */
export default function EnquiryFields({ db, form, setForm, errors }) {
  const o = originCode(db, form);
  const isOther = o === 'OTHER';
  const needsNotif = o === 'BTN' || o === 'FOREIGN';
  const locked = lockedCountry(db, form);

  const update = (patch) => {
    let next = { ...form, ...patch };
    if ('originId' in patch) {
      if (codeOf(db, patch.originId) !== 'OTHER') next = { ...next, sourceId: '', entity: '' };
      if (codeOf(db, patch.originId) === 'OTHER') next = { ...next, notificationNo: '', wtoNepId: '' };
      next = { ...next, countryRaisingId: '', countryReceivingId: '' };
    }
    if ('sourceId' in patch) next = { ...next, countryRaisingId: '', countryReceivingId: '' };
    if ('categoryId' in patch) next.subcategoryId = '';
    setForm(applyAutoCountries(db, next));
  };
  const set = (k) => (e) => update({ [k]: e.target.value });
  const notifLive = form.notificationNo ? validateWtoSymbol(form.notificationNo) : null;

  return (
    <div className="space-y-5">
      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-800">Origin & classification</h3>
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Enquiry Origin" required error={errors.originId}>
            <Select options={options(db, 'origin')} value={form.originId} onChange={set('originId')} />
          </Field>
          {isOther && (
            <Field label="Enquiry Source" required error={errors.sourceId}>
              <Select options={options(db, 'source')} value={form.sourceId} onChange={set('sourceId')} />
            </Field>
          )}
          {isOther && (
            <Field label="Entity Raising Enquiry" required error={errors.entity} hint="Organisation, agency or individual">
              <Input value={form.entity} onChange={set('entity')} />
            </Field>
          )}
          <Field label="Enquiry Category" required error={errors.categoryId}>
            <Select options={options(db, 'category')} value={form.categoryId} onChange={set('categoryId')} />
          </Field>
          <Field label="Enquiry Sub-category" error={errors.subcategoryId} hint={!form.categoryId ? 'Select a category first' : null}>
            <Select options={form.categoryId ? options(db, 'subcategory', form.categoryId) : []} value={form.subcategoryId} onChange={set('subcategoryId')} disabled={!form.categoryId} />
          </Field>
          <Field label="Enquiry Related" required error={errors.relatedId}>
            <Select options={options(db, 'related')} value={form.relatedId} onChange={set('relatedId')} />
          </Field>
          <Field label="Information Classification" error={errors.classificationId} hint="Trade-sensitive records are visible only to cleared users">
            <Select options={options(db, 'classification')} value={form.classificationId} onChange={set('classificationId')} />
          </Field>
        </div>
      </section>

      {form.originId && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-slate-800">Parties, date & channel</h3>
          {locked && <Alert className="mb-3">Bhutan is assigned automatically as the {locked === 'countryRaisingId' ? 'country raising' : 'country receiving'} the enquiry.</Alert>}
          {isOther && !form.sourceId && <Alert tone="amber" className="mb-3">Select the Enquiry Source to determine whether the enquiry is raised by or received by Bhutan.</Alert>}
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Country Raising Enquiry" required error={errors.countryRaisingId}>
              <Select options={options(db, 'country')} value={form.countryRaisingId} onChange={set('countryRaisingId')} disabled={locked === 'countryRaisingId' || codeOf(db, form.sourceId) === 'DOMESTIC'} />
            </Field>
            <Field label="Country Receiving Enquiry" required error={errors.countryReceivingId}>
              <Select options={options(db, 'country')} value={form.countryReceivingId} onChange={set('countryReceivingId')} disabled={locked === 'countryReceivingId'} />
            </Field>
            <Field label={dateLabel(db, form)} required error={errors.date}>
              <Input type="date" max={today()} value={form.date} onChange={set('date')} />
            </Field>
            <Field label={channelLabel(db, form)} required error={errors.channelId}>
              <Select options={options(db, 'channel')} value={form.channelId} onChange={set('channelId')} />
            </Field>
            <Field label="Source Verification Method" error={errors.verificationId}>
              <Select options={options(db, 'verification')} value={form.verificationId} onChange={set('verificationId')} />
            </Field>
            {needsNotif && (
              <Field label="WTO SPS National Enquiry Point" hint="Counterpart enquiry point, if known">
                <Select options={options(db, 'wtoNep')} value={form.wtoNepId} onChange={set('wtoNepId')} />
              </Field>
            )}
          </div>
        </section>
      )}

      {needsNotif && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-slate-800">Linked notification</h3>
          <Field label="Notification No." required error={errors.notificationNo || notifLive}
            hint="WTO document symbol incl. addenda/corrigenda/revisions, e.g. G/SPS/N/BTN/12/Add.1. Several enquiries may link to one notification.">
            <Input className="font-mono" value={form.notificationNo} onChange={(e) => update({ notificationNo: e.target.value.toUpperCase().replace(/ADD\./g, 'Add.').replace(/REV\./g, 'Rev.').replace(/CORR\./g, 'Corr.') })} />
          </Field>
          <WtoCheck symbol={form.notificationNo} />
        </section>
      )}

      <Field label="Summary of Enquiry Request" required error={errors.summary}>
        <Textarea rows={4} value={form.summary} onChange={set('summary')} />
      </Field>
    </div>
  );
}
