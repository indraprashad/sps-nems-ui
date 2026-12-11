import { useState, useRef } from 'react';
import { getFarmProfile, farmAction } from '../../../../services/farmServices';
import { getGewogs, getVillages } from '../../../../services/locationServices';
import { lookupCitizen } from '../../../../services/citizenServices';
import { useDzongkhags } from '../../../../hooks/useDzongkhags';
import { ApiUtils } from '../../../../utils/ApiUtils';
import { SNACKBAR_OPEN } from '../../../../reducers';
import ConfirmDialog from '../../../../common/ConfirmDialog/ConfirmDialog';
import RegisteredFarmSection from './RegisteredFarmSection';
import NonRegisteredFarmSection from './NonRegisteredFarmSection';

const FarmDetailsSection = ({ form, onChange, initialFarm = null, hideToggle = false }) => {
  const [selectedFarm, setSelectedFarm] = useState(() => {
    if (!initialFarm) return null;
    const merged = { ...initialFarm, ...(initialFarm.profile ?? {}) };
    const label = merged.farm_specification || merged.farm_name || merged.owner_name || '-';
    return { ...merged, _label: label };
  });
  const [cidStatus, setCidStatus] = useState(null);
  const [cidMessage, setCidMessage] = useState('');
  const [gewogs, setGewogs] = useState([]);
  const [villages, setVillages] = useState([]);
  const [gpsConfirm, setGpsConfirm] = useState(null);
  const selectedFarmIdRef = useRef(null);

  const isRegistered = form.farm_type_toggle !== 'non_registered';
  const s = key => val => onChange({ ...form, [key]: val });
  const dzongkhags = useDzongkhags(!isRegistered);

  const handleDzongkhag = (id) => {
    onChange({ ...form, dzongkhag_id: id, gewog_id: '', village_id: '' });
    setGewogs([]);
    setVillages([]);
    if (id) getGewogs(id).then(r => setGewogs(r.data ?? [])).catch(() => { });
  };

  const handleGewog = (id) => {
    onChange({ ...form, gewog_id: id, village_id: '' });
    setVillages([]);
    if (id) getVillages(id).then(r => setVillages(r.data ?? [])).catch(() => { });
  };

  const handleFarmSelect = async (opt) => {
    selectedFarmIdRef.current = opt.id;
    const base = opt.raw ?? {};
    onChange(prev => ({ ...prev, farm_id: opt.id }));
    setSelectedFarm({ ...base, _label: opt.primary });
    try {
      const [profileRes, farmRes] = await Promise.all([
        getFarmProfile(opt.id),
        farmAction('GET', opt.id, null, null),
      ]);
      if (selectedFarmIdRef.current !== opt.id) return;
      const profile = profileRes.data ?? profileRes;
      const farm = farmRes.data ?? farmRes;
      setSelectedFarm({ ...base, ...profile, _label: profile.farm_specification || profile.farm_name || profile.owner_name || opt.primary });
      if (profile.total_animals != null) {
        onChange(prev => ({ ...prev, farm_id: opt.id, animals_present: profile.total_animals }));
      }
      if (farm.latitude != null && farm.longitude != null) {
        setGpsConfirm({ latitude: farm.latitude, longitude: farm.longitude });
      }
    } catch {
      if (selectedFarmIdRef.current !== opt.id) return;
      ApiUtils.dispatch({
        type: SNACKBAR_OPEN,
        payload: { isNotify: true, severity: 'error', message: 'Failed to load farm profile details. Please try selecting the farm again.' },
      });
    }
  };

  const handleFarmClear = () => {
    onChange({ ...form, farm_id: '' });
    setSelectedFarm(null);
  };

  const handleGpsConfirm = () => {
    onChange(prev => ({ ...prev, gps_latitude: gpsConfirm.latitude, gps_longitude: gpsConfirm.longitude }));
    setGpsConfirm(null);
  };

  const handleGpsCancel = () => setGpsConfirm(null);

  const handleCidChange = async (val) => {
    onChange(prev => ({ ...prev, farmer_cid: val, farmer_name: '' }));
    setCidStatus(null);
    setCidMessage('');
    if (val.length === 11) {
      setCidStatus('loading');
      try {
        const res = await lookupCitizen(val);
        const citizen = res.data;
        if (citizen.full_name) {
          onChange(prev => ({
            ...prev,
            farmer_cid: val,
            farmer_name: citizen.full_name,
            dzongkhag_id: citizen.dzongkhag_id || prev.dzongkhag_id,
            gewog_id: citizen.gewog_id || prev.gewog_id,
            village_id: citizen.village_id || prev.village_id,
          }));
          setCidStatus('verified');

          setGewogs([]);
          setVillages([]);
          if (citizen.dzongkhag_id) {
            const gewogRes = await getGewogs(citizen.dzongkhag_id).catch(() => null);
            setGewogs(gewogRes?.data ?? []);
          }
          if (citizen.gewog_id) {
            const villageRes = await getVillages(citizen.gewog_id).catch(() => null);
            setVillages(villageRes?.data ?? []);
          }
        } else {
          setCidStatus('manual');
          setCidMessage(citizen.message || 'Name not available. Please enter manually.');
        }
      } catch {
        setCidStatus('error');
        setCidMessage('Lookup failed. Please enter the name manually.');
      }
    }
  };

  const handleToggle = (val) => {
    onChange({
      ...form,
      farm_type_toggle: val,
      farm_id: '', farmer_cid: '', farmer_name: '',
      farm_type: '', farm_category: '',
      dzongkhag_id: '', gewog_id: '', village_id: '', mobile_no: '',
    });
    setSelectedFarm(null);
    setCidStatus(null);
    setCidMessage('');
    setGewogs([]);
    setVillages([]);
  };

  return (
    <div className="space-y-4">
      {!hideToggle && (
        <div className="flex gap-5">
          {[{ val: 'registered', label: 'Registered Farm' }, { val: 'non_registered', label: 'Non-Registered Farm' }].map(opt => (
            <label key={opt.val} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio" name="farm_type_toggle" value={opt.val}
                checked={form.farm_type_toggle === opt.val}
                onChange={() => handleToggle(opt.val)}
                className="accent-forest-2 w-4 h-4"
              />
              <span className="text-sm font-semibold text-ink">{opt.label}</span>
            </label>
          ))}
        </div>
      )}

      {isRegistered ? (
        <RegisteredFarmSection
          form={form}
          initialFarm={initialFarm}
          selectedFarm={selectedFarm}
          onFarmSelect={handleFarmSelect}
          onFarmClear={handleFarmClear}
        />
      ) : (
        <NonRegisteredFarmSection
          form={form}
          s={s}
          cidStatus={cidStatus}
          cidMessage={cidMessage}
          onCidChange={handleCidChange}
          dzongkhags={dzongkhags}
          gewogs={gewogs}
          villages={villages}
          onDzongkhag={handleDzongkhag}
          onGewog={handleGewog}
        />
      )}

      <ConfirmDialog
        open={!!gpsConfirm}
        title="Update GPS Coordinate?"
        message="This farm already has a GPS coordinate on record from PPFRS. Do you want to update the assessment's location to this farm's registered coordinate?"
        confirmLabel="Update"
        cancelLabel="Keep Current"
        variant="amber"
        onConfirm={handleGpsConfirm}
        onCancel={handleGpsCancel}
      />
    </div>
  );
};

export default FarmDetailsSection;
