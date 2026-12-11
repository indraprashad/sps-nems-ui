import { ClipboardList, User, MapPin, PlusCircle } from 'lucide-react';
import { FARM_TYPE_LABEL } from '../farmConstants';
import { DisplayField as Field, Btn } from './ui';
import { Card, BoolField, StateBadge } from './FarmDetailParts';
import { formatDate, titleCase as fmt } from '../../../../utils/format';
import AssessmentSummaryCard from '../../assessment/components/AssessmentSummaryCard';

const FarmDetailTabContent = ({ farm, activeTab, isAdmin, onOpenProfileModal }) => {
  const p = farm.profile;
  const loc = farm.location;

  if (activeTab === 'farm_info') return (
    <Card icon={ClipboardList} title="Farm Information">
      {farm.farm_type && <Field label="Farm Type" value={FARM_TYPE_LABEL[farm.farm_type] ?? farm.farm_type} />}
      {farm.farm_registration_type && <Field label="Registration Type" value={fmt(farm.farm_registration_type)} />}
      {farm.year_of_establishment && <Field label="Year of Establishment" value={farm.year_of_establishment} />}
      {farm.registrar_approved_date && <Field label="Approved Date" value={formatDate(farm.registrar_approved_date)} />}
    </Card>
  );

  if (activeTab === 'owner_profile') return p ? (
    <Card icon={User} title="Owner & Profile">
      {p.owner_name && <Field label="Owner Name" value={p.owner_name} />}
      {p.owner_contact && <Field label="Owner Contact" value={p.owner_contact} />}
      {p.farm_specification && <Field label="Farm Specification" value={p.farm_specification} />}
      {p.farm_category && <Field label="Farm Category" value={fmt(p.farm_category)} />}
      {p.carrying_capacity != null && <Field label="Carrying Capacity" value={String(p.carrying_capacity)} />}
      {p.land_ownership_type && <Field label="Land Ownership" value={fmt(p.land_ownership_type)} />}
      {p.literacy_level && <Field label="Literacy Level" value={fmt(p.literacy_level)} />}
      {p.total_animals != null && <Field label="Total Animals" value={String(p.total_animals)} />}
      {p.registration_date && <Field label="Registration Date" value={formatDate(p.registration_date)} />}
      {p.deregistration_date && <Field label="Deregistration Date" value={formatDate(p.deregistration_date)} />}
      {p.ppfrs_synced_at && <Field label="PPFRS Synced" value={formatDate(p.ppfrs_synced_at)} />}
      <BoolField label="CID Verified" value={p.cid_verified} />
      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">Registration Status</p>
        <StateBadge state={p.registration_status} />
      </div>
    </Card>
  ) : (
    <div className="bg-white rounded-xl p-8 flex flex-col items-center gap-3 text-center">
      <p className="text-sm font-semibold text-ink">No profile yet</p>
      <p className="text-xs text-gray-400">No owner or registration details available for this farm</p>
      {!isAdmin && (
        <Btn onClick={onOpenProfileModal}>
          <PlusCircle className="w-4 h-4" /> Add Profile
        </Btn>
      )}
    </div>
  );

  if (activeTab === 'location') return (
    <Card icon={MapPin} title="Location">
      {loc?.dzongkhag && <Field label="Dzongkhag" value={loc.dzongkhag} />}
      {loc?.gewog && <Field label="Gewog" value={loc.gewog} />}
      {loc?.village && <Field label="Village" value={loc.village} />}
      {farm.location_name && <Field label="Location Name" value={farm.location_name} />}
      {farm.latitude && <Field label="Latitude" value={farm.latitude} />}
      {farm.longitude && <Field label="Longitude" value={farm.longitude} />}
    </Card>
  );

  if (activeTab === 'assessments') {
    const assessments = [...(farm.assessments ?? [])].sort(
      (a, b) => new Date(b.assessed_at) - new Date(a.assessed_at)
    );
    return (
      <div className="bg-white rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
          <h3 className="text-sm font-bold text-ink uppercase tracking-wide">Past Assessment Records</h3>
        </div>
        {assessments.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">No assessments recorded for this farm</p>
        ) : (
          <div className="space-y-3">
            {assessments.map(a => (
              <AssessmentSummaryCard key={a.id} assessment={a} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
};

export default FarmDetailTabContent;
