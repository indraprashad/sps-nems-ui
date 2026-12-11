import { useState } from 'react';
import { Save } from 'lucide-react';
import { useAction, useStore } from '../../store/StoreContext';
import { updateSettings } from '../../actions/settings';
import { NUMBER_GROUPS, TOGGLES } from '../../lib/settingsDefs';
import { Alert, Button, Card, Field, Input, PageHeader, Select } from '../../components/ui';
import ZestStatusCard from './settings/ZestStatusCard';

/** Configurable thresholds, schedules and integrations (ToR 3.1.4 b) — validated, audited with before/after. */
export default function Settings() {
  const { db } = useStore();
  const act = useAction();
  const [f, setF] = useState({ ...db.settings });
  const [errors, setErrors] = useState({});
  const save = () => {
    const res = act(updateSettings, [f]);
    setErrors(res.ok ? {} : res.error.fields || {});
    if (res.ok) setF({ ...f });
  };
  const result = (ok, changed) => (ok && changed === false ? 'No changes to save' : null);
  const onSave = () => {
    const res = act(updateSettings, [f], 'Settings saved; changes logged with before/after values');
    setErrors(res.ok ? {} : res.error.fields || {});
    const note = result(res.ok, res.result);
    if (note) setErrors({ _note: note });
  };
  void save;

  return (
    <div className="max-w-5xl">
      <PageHeader title="System Settings" subtitle="Business rules held as configuration, not code. Every change is audited with before and after values."
        actions={<Button icon={Save} onClick={onSave}>Save settings</Button>} />
      {errors._note && <Alert className="mb-4">{errors._note}</Alert>}
      {NUMBER_GROUPS.map(([title, fields]) => (
        <Card key={title} title={title} className="mb-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fields.map(([k, l, hint, min, max]) => (
              <Field key={k} label={l} hint={`${hint} (${min}–${max})`} error={errors[k]}>
                <Input type="number" min={min} max={max} value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
              </Field>
            ))}
            {title === 'ZESt & accounts' && (
              <Field label="ZESt re-verification schedule" error={errors.zestRecheck}>
                <Select placeholder={null} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }]} value={f.zestRecheck} onChange={(e) => setF({ ...f, zestRecheck: e.target.value })} />
              </Field>
            )}
          </div>
        </Card>
      ))}
      <Card title="Integrations (demo simulation)" className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {TOGGLES.map(([k, l, hint]) => (
            <label key={k} className="flex items-start gap-2 rounded-md border border-slate-200 p-3 text-sm">
              <input type="checkbox" className="mt-1" checked={!!f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />
              <span><span className="font-medium text-slate-800">{l}</span><span className="block text-xs text-slate-600">{hint}</span></span>
            </label>
          ))}
        </div>
        <Alert className="mt-4">Switch an integration off and save to see the outage behaviour. Switch it back on and the queued work is retried automatically.</Alert>
      </Card>
      <ZestStatusCard />
    </div>
  );
}
