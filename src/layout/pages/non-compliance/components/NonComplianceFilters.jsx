import { Inp, Sel, Field } from './ui';
import { NC_STATUSES } from '../nonComplianceConstants';
import { FARM_TYPES } from '../../farm/farmConstants';
import { useDzongkhags } from '../../../../hooks/useDzongkhags';

const NonComplianceFilters = ({
  status, dzongkhagId, farmType, identifiedFrom, identifiedTo,
  onStatusChange, onDzongkhagChange, onFarmTypeChange, onIdentifiedFromChange, onIdentifiedToChange,
}) => {
  const dzongkhags = useDzongkhags();

  return (
    <div className="bg-white p-4 rounded-xl space-y-3">
      <div className="flex flex-col lg:flex-row gap-3 flex-wrap">
        <Sel value={status} onChange={onStatusChange} className="w-full lg:w-44">
          <option value="">All Statuses</option>
          {NC_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Sel>
        <Sel value={dzongkhagId} onChange={onDzongkhagChange} className="w-full lg:w-56">
          <option value="">All Dzongkhags</option>
          {dzongkhags.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Sel>
        <Sel value={farmType} onChange={onFarmTypeChange} className="w-full lg:w-48">
          <option value="">All Farm Types</option>
          {FARM_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </Sel>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Field label="Identified From">
            <Inp type="date" value={identifiedFrom} onChange={e => onIdentifiedFromChange(e.target.value)} />
          </Field>
        </div>
        <div className="flex-1">
          <Field label="Identified To">
            <Inp type="date" value={identifiedTo} onChange={e => onIdentifiedToChange(e.target.value)} />
          </Field>
        </div>
      </div>
    </div>
  );
};

export default NonComplianceFilters;
