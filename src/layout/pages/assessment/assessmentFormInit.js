import { CHECKLIST_VERSION } from './assessmentConstants';
import { getKv, draftLsKey } from '../../../utils/offlineDb';
import { toDateTimeLocalValue } from './assessmentUtils';

export const EMPTY = {
  farm_type_toggle: 'registered',
  farm_id: '',
  farmer_cid: '',
  farmer_name: '',
  farm_type: '',
  farm_category: '',
  dzongkhag_id: '',
  gewog_id: '',
  village_id: '',
  mobile_no: '',
  assessment_type: 'planned',
  inspector_office: '',
  checklist_version: CHECKLIST_VERSION,
  assessed_at: toDateTimeLocalValue(new Date()),
  gps_latitude: '',
  gps_longitude: '',
  animals_present: '',
  device_id: '',
  parent_assessment_id: '',
};

export const loadDraftSnapshot = async (draftId) => {
  try {
    return await getKv(draftLsKey(draftId));
  } catch {
    return null;
  }
};

export const initForm = (draft, location) => {
  if (draft) {
    return {
      farm_type_toggle: 'registered',
      farm_id: draft.farm_id ?? '',
      farmer_cid: '', farmer_name: '', farm_type: '', farm_category: '',
      dzongkhag_id: '', gewog_id: '', village_id: '', mobile_no: '',
      assessment_type: draft.assessment_type ?? 'planned',
      inspector_office: draft.inspector_office ?? '',
      checklist_version: draft.checklist_version ?? CHECKLIST_VERSION,
      assessed_at: toDateTimeLocalValue(draft.assessed_at ? new Date(draft.assessed_at) : new Date()),
      gps_latitude: draft.gps_latitude ?? '',
      gps_longitude: draft.gps_longitude ?? '',
      animals_present: draft.animals_present ?? '',
      device_id: draft.device_id ?? '',
      parent_assessment_id: draft.parent_assessment_id ?? '',
    };
  }
  const prefillId = location.state?.prefill_farm_id;
  const prefillFarm = location.state?.prefill_farm;
  if (prefillId) return {
    ...EMPTY,
    farm_id: prefillId,
    farm_type_toggle: 'registered',
    ...(prefillFarm?.latitude && Math.abs(Number(prefillFarm.latitude)) <= 90 && Math.abs(Number(prefillFarm.longitude)) <= 180
      ? { gps_latitude: prefillFarm.latitude, gps_longitude: prefillFarm.longitude }
      : {}),
  };
  if (location.state?.non_registered) return { ...EMPTY, farm_type_toggle: 'non_registered' };
  return EMPTY;
};

export const initExistingEvidence = (draft) => {
  if (!draft?.responses) return {};
  return Object.fromEntries(
    draft.responses
      .filter(r => r.evidence?.length)
      .map(r => [r.checklist_item_id, r.evidence])
  );
};

export const initResponses = (draft) => {
  if (!draft) return {};
  if (draft.responses) {
    return Object.fromEntries(
      draft.responses.map(r => [r.checklist_item_id, r.score === null
        ? { is_na: true, score: '', observation: r.observation ?? '' }
        : { score: String(r.score), observation: r.observation ?? '' }])
    );
  }
  return {};
};
