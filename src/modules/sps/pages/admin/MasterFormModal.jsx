import { useState } from 'react';
import { Alert, Button, ConfirmDialog, Field, Input, Modal, Select } from '../../components/ui';
import { useAction, useStore } from '../../store/StoreContext';
import { addMaster, replaceMaster } from '../../actions/masters';
import { label, options, typeLabel } from '../../lib/masters';
import { today } from '../../lib/utils';

/** Add a value, or "replace" one (new value + deactivate old) — meaning never changes in place. */
export default function MasterFormModal({ type, record, onClose }) {
  const { db } = useStore();
  const act = useAction();
  const [f, setF] = useState({
    name: record?.name || '', code: record?.code || '', parentId: record?.parentId || '',
    effectiveFrom: today(), sortOrder: record?.sortOrder ?? 999,
  });
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = () => {
    setConfirming(false);
    const res = record
      ? act(replaceMaster, [record.id, f], 'New value created; previous value deactivated')
      : act(addMaster, [type, f], 'Value added');
    if (res.ok) onClose(); else setErrors(res.error.fields || {});
  };
  return (
    <Modal open onClose={onClose} title={record ? `Replace “${record.name}”` : `Add ${typeLabel(type)}`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={record ? () => setConfirming(true) : submit} disabled={!f.name.trim()}>{record ? 'Create replacement…' : 'Add'}</Button></>}>
      {record && <Alert tone="amber">Existing values cannot change meaning in place. A new value will be created and “{record.name}” will be deactivated with an end date of today. Saved enquiries keep the original label.</Alert>}
      {type === 'subcategory' && (
        <Field label="Parent category" required error={errors.parentId}>
          <Select options={options(db, 'category')} value={f.parentId} onChange={set('parentId')} />
        </Field>
      )}
      <Field label="Name" required error={errors.name}><Input value={f.name} onChange={set('name')} autoFocus /></Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Code" hint={record?.code ? 'Drives system rules — keep unchanged' : 'Optional'}><Input value={f.code} onChange={set('code')} disabled={!!record?.code} /></Field>
        <Field label="Effective from" required error={errors.effectiveFrom}><Input type="date" value={f.effectiveFrom} onChange={set('effectiveFrom')} /></Field>
        <Field label="Display order"><Input type="number" value={f.sortOrder} onChange={set('sortOrder')} /></Field>
      </div>
      <ConfirmDialog open={confirming} tone="danger" title="Replace this value?" confirmLabel="Create replacement"
        message="This cannot be undone. The old value is deactivated (not deleted) and the new value is used for new records."
        rows={[['Old value', record?.name], ['New value', f.name], ['Code', f.code || '—'], ['Parent', f.parentId ? label(db, f.parentId) : null], ['Effective from', f.effectiveFrom]]}
        onConfirm={submit} onCancel={() => setConfirming(false)} />
    </Modal>
  );
}
