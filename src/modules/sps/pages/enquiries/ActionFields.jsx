import { Field, Input, Select, Textarea } from '../../components/ui';
import { codeOf, options } from '../../lib/masters';
import { today } from '../../lib/utils';

/**
 * Shared attribution/response fields used at registration and in follow-ups (FRD 5.3.4 BR-1 BL7).
 * `keys` maps logical names to the form's property names.
 */
export default function ActionFields({ db, value, onChange, errors = {}, required, keys = {} }) {
  const k = { type: 'actionTypeId', by: 'actionById', ca: 'competentAuthorityId', date: 'actionDate', summary: 'actionSummary', ...keys };
  const set = (name) => (e) => {
    const next = { ...value, [name]: e.target.value };
    if (name === k.by && codeOf(db, e.target.value) !== 'CA') next[k.ca] = '';
    onChange(next);
  };
  const isCa = codeOf(db, value[k.by]) === 'CA';
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="Action Type" required={required} error={errors[k.type]}>
        <Select options={options(db, 'actionType')} value={value[k.type] || ''} onChange={set(k.type)} />
      </Field>
      <Field label="Action Taken By" required={required} error={errors[k.by]}>
        <Select options={options(db, 'actionBy')} value={value[k.by] || ''} onChange={set(k.by)} />
      </Field>
      {isCa && (
        <Field label="Competent Authority" required error={errors[k.ca]}>
          <Select options={options(db, 'competentAuthority')} value={value[k.ca] || ''} onChange={set(k.ca)} />
        </Field>
      )}
      <Field label="Action Date" required={required} error={errors[k.date]}>
        <Input type="date" max={today()} value={value[k.date] || ''} onChange={set(k.date)} />
      </Field>
      <Field label="Action / Response Summary" required={required} error={errors[k.summary]} className="md:col-span-2">
        <Textarea value={value[k.summary] || ''} onChange={set(k.summary)} />
      </Field>
    </div>
  );
}
