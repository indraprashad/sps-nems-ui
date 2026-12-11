import { useState } from 'react';
import { createFollowUp } from '../../../../services/assessmentServices';
import { dateTimeLocalToISOString } from '../assessmentUtils';
import { uploadPhotosForIds, withEvidenceIds } from './evidenceIds';

const useFollowUpSubmit = (assessmentId, form, responses, navigate, overallObservation, photos) => {
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      // Queued offline uploads share the follow-up request's group
      // (/assessments/{id}/follow-up), so they replay before it.
      const idsByItem = await uploadPhotosForIds(photos, `assessments:${assessmentId}`);
      const res = await createFollowUp(assessmentId, withEvidenceIds({
        inspector_office: form.inspector_office || undefined,
        assessed_at: dateTimeLocalToISOString(form.assessed_at),
        gps_latitude: form.gps_latitude !== '' ? Number(form.gps_latitude) : undefined,
        gps_longitude: form.gps_longitude !== '' ? Number(form.gps_longitude) : undefined,
        animals_present: form.animals_present !== '' ? Number(form.animals_present) : 0,
        device_id: form.device_id || undefined,
        overall_observation: overallObservation || undefined,
        responses: Object.entries(responses).map(([checklist_item_id, r]) => ({
          checklist_item_id,
          score: r.is_na ? null : Number(r.score),
          observation: r.observation ?? '',
        })),
      }, idsByItem));

      // A follow-up queued offline has no id yet - go back to its parent instead.
      const followUpId = res.data?.id;
      navigate(`/assessments/${followUpId ?? assessmentId}`, { replace: true });
    } catch {
      // ApiUtils already showed the error; the form stays open to retry.
    } finally { setSaving(false); }
  };

  return { saving, handleSubmit };
};

export default useFollowUpSubmit;
