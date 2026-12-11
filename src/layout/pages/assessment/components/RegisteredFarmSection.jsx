import { FARM_TYPE_LABEL } from '../../farm/farmConstants';
import { Field } from './ui';
import AsyncSelect from './AsyncSelect';
import { createFarmFetcher } from './farmClientSearch';

const DisplayRow = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-400 font-semibold mb-0.5">{label}</p>
    <p className="text-sm text-ink font-medium">{value || '—'}</p>
  </div>
);

const getCidVerifiedLabel = (cidVerified) => {
  if (cidVerified == null) return null;
  return cidVerified ? 'Yes' : 'No';
};

const fetchFarms = createFarmFetcher(f => ({
  id: f.id,
  primary: f.profile?.farm_specification || f.profile?.owner_name || f.application_no || '-',
  secondary: [f.farm_type?.replace(/_/g, ' '), f.location?.dzongkhag].filter(Boolean).join(' · '),
  raw: f,
}));

const RegisteredFarmSection = ({ form, initialFarm, selectedFarm, onFarmSelect, onFarmClear }) => (
  <div className="space-y-3">
    {!initialFarm && (
      <Field label="Select Farm" required>
        <AsyncSelect
          value={form.farm_id}
          displayText={selectedFarm?._label}
          onSelect={onFarmSelect}
          onClear={onFarmClear}
          fetchOptions={fetchFarms}
          placeholder="Search farm by name…"
          noResultsText="No farms found"
        />
      </Field>
    )}
    {selectedFarm && (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 p-3 bg-sage/60 rounded-xl border border-forest-2/10">
        <DisplayRow label="Farm Type" value={FARM_TYPE_LABEL[selectedFarm.farm_type] ?? selectedFarm.farm_type?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} />
        <DisplayRow label="Farm Category" value={selectedFarm.farm_category?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} />
        <DisplayRow label="Farmer Name" value={selectedFarm.owner_name} />
        <DisplayRow label="CID Verified" value={getCidVerifiedLabel(selectedFarm.cid_verified)} />
        {selectedFarm.mobile_no && <DisplayRow label="Mobile No" value={selectedFarm.mobile_no} />}
        <DisplayRow label="Dzongkhag" value={selectedFarm.location?.dzongkhag} />
        <DisplayRow label="Gewog" value={selectedFarm.location?.gewog} />
        <DisplayRow label="Reg. Date" value={selectedFarm.registration_date?.split('T')[0]} />
      </div>
    )}
  </div>
);

export default RegisteredFarmSection;
