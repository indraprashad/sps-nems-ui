import { useState } from 'react';
import { assessmentAction, submitAssessment, createNonRegisteredFarm, createAssessmentWithEvidence } from '../../../../services/assessmentServices';
import { removeKv, queueDraftSubmit, draftLsKey, newClientId } from '../../../../utils/offlineDb';
import { ApiUtils } from '../../../../utils/ApiUtils';
import { SNACKBAR_OPEN } from '../../../../reducers';
import { dateTimeLocalToISOString } from '../assessmentUtils';
import { uploadPhotosForIds, withEvidenceIds } from './evidenceIds';

const flattenPhotos = (photos) => {
  const files = [];
  const checklist_item_ids = [];
  Object.entries(photos || {}).forEach(([itemId, list]) => {
    (list || []).forEach(file => {
      files.push(file);
      checklist_item_ids.push(itemId);
    });
  });
  return { files, checklist_item_ids };
};

const buildAssessmentPayload = (form, overallObservation, responses) => ({
  assessment_type: form.assessment_type,
  inspector_office: form.inspector_office || null,
  checklist_version: form.checklist_version,
  assessed_at: dateTimeLocalToISOString(form.assessed_at),
  gps_latitude: form.gps_latitude !== '' ? Number(form.gps_latitude) : undefined,
  gps_longitude: form.gps_longitude !== '' ? Number(form.gps_longitude) : undefined,
  animals_present: form.animals_present !== '' ? Number(form.animals_present) : 0,
  device_id: form.device_id || undefined,
  parent_assessment_id: form.parent_assessment_id || undefined,
  overall_observation: overallObservation || undefined,
  responses: Object.entries(responses).map(([checklist_item_id, r]) => ({
    checklist_item_id,
    score: r.is_na ? null : Number(r.score),
    observation: r.is_na ? (r.observation ?? '') : undefined,
  })),
});

// Same group as the draft-submit compound row (see groupKeyFor), so queued
// uploads replay before the PATCH that claims them.
const draftGroup = (draftId) => `assessments:${draftId}`;

const submitDraftOnline = async (draft, assessmentPayload, photos) => {
  const idsByItem = await uploadPhotosForIds(photos);
  await assessmentAction('PATCH', draft.id, null, withEvidenceIds(assessmentPayload, idsByItem));
  await submitAssessment(draft.id);
  await removeKv(draftLsKey(draft.id));
};

const queueDraftOffline = async (draft, assessmentPayload, photos) => {
  // While offline, baseApi queues each upload instead of sending it; they share
  // the draft's group, so they replay before the PATCH+submit that claims them.
  const idsByItem = await uploadPhotosForIds(photos, draftGroup(draft.id));
  await queueDraftSubmit(draft.id, withEvidenceIds(assessmentPayload, idsByItem));
  ApiUtils.dispatch({
    type: SNACKBAR_OPEN,
    payload: { isNotify: true, severity: 'warning', message: 'You are offline. This submission has been queued and will sync when you reconnect.' },
  });
};

const submitNonRegisteredFarm = async (form, assessmentPayload, photos) => {
  const queueGroup = `non-registered:${newClientId()}`;
  const idsByItem = await uploadPhotosForIds(photos, queueGroup);
  await createNonRegisteredFarm({
    dzongkhag_id: form.dzongkhag_id,
    gewog_id: form.gewog_id,
    village_id: form.village_id || undefined,
    farm_type: form.farm_type,
    owner_cid: form.farmer_cid,
    owner_name: form.farmer_name,
    owner_contact: form.mobile_no || undefined,
    farm_category: form.farm_category,
    latitude: form.gps_latitude ? String(form.gps_latitude) : undefined,
    longitude: form.gps_longitude ? String(form.gps_longitude) : undefined,
    assessment: withEvidenceIds(assessmentPayload, idsByItem),
  }, queueGroup);
};

const submitRegisteredFarmWithEvidence = async (form, assessmentPayload, photos) => {
  const { files, checklist_item_ids } = flattenPhotos(photos);
  const formData = new FormData();
  formData.append('data', JSON.stringify({ ...assessmentPayload, farm_id: form.farm_id }));
  files.forEach(file => formData.append('files', file));
  checklist_item_ids.forEach(id => formData.append('checklist_item_ids', id));
  await createAssessmentWithEvidence(formData);
};

const useAssessmentSubmit = (form, draft, responses, navigate, overallObservation, photos) => {
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const assessmentPayload = buildAssessmentPayload(form, overallObservation, responses);

      if (draft) {
        if (navigator.onLine) {
          await submitDraftOnline(draft, assessmentPayload, photos);
        } else {
          await queueDraftOffline(draft, assessmentPayload, photos);
        }
      } else if (form.farm_type_toggle === 'non_registered') {
        await submitNonRegisteredFarm(form, assessmentPayload, photos);
      } else {
        await submitRegisteredFarmWithEvidence(form, assessmentPayload, photos);
      }

      navigate('/assessments');
    } catch {
      // ApiUtils already showed the error; the form stays open to retry.
    } finally { setSaving(false); }
  };

  return { saving, handleSubmit };
};

export default useAssessmentSubmit;
