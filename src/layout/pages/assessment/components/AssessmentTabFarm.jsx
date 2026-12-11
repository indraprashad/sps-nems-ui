import { Card, Chip } from './AssessmentDetailParts';
import { DisplayField as Field } from './ui';
import { FARM_TYPE_LABEL, STATE_COLORS } from '../../farm/farmConstants';
import { fmtDate } from '../assessmentUtils';

const AssessmentTabFarm = ({ farm }) => {
  if (!farm) return (
    <div className="bg-white rounded-xl p-8 text-center text-sm text-gray-400">No farm linked to this assessment</div>
  );

  const p = farm.profile;
  const loc = farm.location;

  return (
    <Card title="Farm">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
        {farm.application_no && <Field label="Application No" value={farm.application_no} />}
        {farm.farm_type && <Field label="Farm Type" value={FARM_TYPE_LABEL[farm.farm_type] ?? farm.farm_type} />}
        {p?.farm_specification && <Field label="Farm Specification" value={p.farm_specification} />}
        {p?.carrying_capacity != null && <Field label="Carrying Capacity" value={String(p.carrying_capacity)} />}
        {p?.land_ownership_type && (
          <Field label="Land Ownership" value={p.land_ownership_type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} />
        )}
        {p?.literacy_level && (
          <Field label="Literacy Level" value={p.literacy_level.replace(/\b\w/g, c => c.toUpperCase())} />
        )}
        {p?.owner_name && <Field label="Owner Name" value={p.owner_name} />}
        {p?.owner_contact && <Field label="Owner Contact" value={p.owner_contact} />}
        {farm.farmer_cid && <Field label="Farmer CID" value={farm.farmer_cid} />}
        {p?.registration_date && <Field label="Registration Date" value={fmtDate(p.registration_date)} />}
        {loc?.dzongkhag && <Field label="Dzongkhag" value={loc.dzongkhag} />}
        {loc?.gewog && <Field label="Gewog" value={loc.gewog} />}
        {loc?.village && <Field label="Village" value={loc.village} />}
      </div>
      <div className="flex items-center gap-2 flex-wrap pt-1">
        <Chip value={farm.state} colorMap={STATE_COLORS} />
      </div>
    </Card>
  );
};

export default AssessmentTabFarm;
