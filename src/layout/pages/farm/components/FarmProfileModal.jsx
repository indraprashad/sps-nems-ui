import { useState, useEffect } from 'react';
import { Inp, Sel, Btn, Modal, Field } from './ui';
import { createFarmProfile, updateFarmProfile } from '../../../../services/farmServices';

const REGISTRATION_STATUSES = [
  { value: 'non_registered', label: 'Non-Registered' },
  { value: 'registered', label: 'Registered' },
  { value: 'deregistered', label: 'Deregistered' },
];

const FARM_CATEGORIES = [
  { value: 'subsistence', label: 'Subsistence Farm' },
  { value: 'semi_commercial', label: 'Semi-commercial Farm' },
  { value: 'commercial', label: 'Commercial Farm' },
];

const EMPTY = {
  farm_name: '',
  farm_category: 'subsistence',
  owner_name: '',
  owner_cid: '',
  owner_contact: '',
  registration_status: 'non_registered',
  registration_date: '',
  deregistration_date: '',
  total_animals: '',
};

const FarmProfileModal = ({ open, onClose, farmId, existingProfile, onSaved }) => {
  const [form, setForm] = useState(EMPTY);
  const [isSaving, setIsSaving] = useState(false);
  const isEditing = !!existingProfile;

  useEffect(() => {
    if (!open) return;
    if (existingProfile) {
      setForm({
        farm_name: existingProfile.farm_name ?? '',
        farm_category: existingProfile.farm_category ?? 'subsistence',
        owner_name: existingProfile.owner_name ?? '',
        owner_cid: existingProfile.owner_cid ?? '',
        owner_contact: existingProfile.owner_contact ?? '',
        registration_status: existingProfile.registration_status ?? 'non_registered',
        registration_date: existingProfile.registration_date ?? '',
        deregistration_date: existingProfile.deregistration_date ?? '',
        total_animals: existingProfile.total_animals != null ? String(existingProfile.total_animals) : '',
      });
    } else {
      setForm(EMPTY);
    }
  }, [open, existingProfile]);

  const set = key => val => setForm(f => ({ ...f, [key]: val }));

  const isValid = form.farm_name.trim() && form.owner_name.trim() &&
    /^\d{11}$/.test(form.owner_cid) && (!form.owner_contact || /^\d{8}$/.test(form.owner_contact)) &&
    form.farm_category && form.registration_status;

  const handleSubmit = async () => {
    setIsSaving(true);
    try {
      const payload = {
        ...form,
        total_animals: form.total_animals !== '' ? Number(form.total_animals) : 0,
        deregistration_date: form.deregistration_date || null,
      };
      const res = isEditing
        ? await updateFarmProfile(farmId, payload)
        : await createFarmProfile(farmId, payload);
      onSaved(res.data);
      onClose();
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Farm Profile' : 'Create Farm Profile'}
      size="xl"
      scrollBody
      footer={
        <div className="flex gap-2 ml-auto">
          <Btn variant="outline" disabled={isSaving} onClick={onClose}>Cancel</Btn>
          <Btn loading={isSaving} disabled={!isValid} onClick={handleSubmit}>
            {isEditing ? 'Update Profile' : 'Create Profile'}
          </Btn>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Farm Name" required>
          <Inp placeholder="e.g. Paro Poultry Farm" value={form.farm_name} onChange={e => set('farm_name')(e.target.value)} />
        </Field>
        <Field label="Farm Category" required>
          <Sel value={form.farm_category} onChange={set('farm_category')} className="w-full">
            {FARM_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Sel>
        </Field>
        <Field label="Owner Name" required>
          <Inp placeholder="Full name" value={form.owner_name} onChange={e => set('owner_name')(e.target.value)} />
        </Field>
        <Field label="Owner CID" required>
          <Inp placeholder="11-digit CID" maxLength={11} value={form.owner_cid} onChange={e => set('owner_cid')(e.target.value)} />
          {form.owner_cid && !/^\d{11}$/.test(form.owner_cid) && (
            <p className="text-xs text-red-400 mt-1">Must be exactly 11 digits</p>
          )}
        </Field>
        <Field label="Contact Number">
          <Inp placeholder="17xxxxxx" maxLength={8} value={form.owner_contact} onChange={e => set('owner_contact')(e.target.value)} />
          {form.owner_contact && !/^\d{8}$/.test(form.owner_contact) && (
            <p className="text-xs text-red-400 mt-1">Must be exactly 8 digits</p>
          )}
        </Field>
        <Field label="Total Animals">
          <Inp type="number" min="0" placeholder="0" value={form.total_animals} onChange={e => set('total_animals')(e.target.value)} />
        </Field>
        <Field label="Registration Status" required>
          <Sel value={form.registration_status} onChange={set('registration_status')} className="w-full">
            {REGISTRATION_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Sel>
        </Field>
        <Field label="Registration Date">
          <Inp type="date" value={form.registration_date} onChange={e => set('registration_date')(e.target.value)} />
        </Field>
        {form.registration_status === 'deregistered' && (
          <Field label="Deregistration Date">
            <Inp type="date" value={form.deregistration_date} onChange={e => set('deregistration_date')(e.target.value)} />
          </Field>
        )}
      </div>
    </Modal>
  );
};

export default FarmProfileModal;
