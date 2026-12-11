import { uploadUnattachedEvidence } from '../../../../services/assessmentServices';
import { newClientId } from '../../../../utils/offlineDb';

// Each picked File keeps one evidence id for the life of the page, so when a
// submit fails after its photos went up (e.g. the PATCH is refused) and the
// officer submits again, the same ids are claimed instead of new copies being
// uploaded and the first ones left behind unowned.
const evidenceIdByFile = new WeakMap();
const uploadedFiles = new WeakSet();

// Photos go up first as unattached evidence under client-generated ids, and the
// assessment request then claims them through responses[].evidence_ids. Offline,
// queueGroup makes the queued uploads replay before the request that references them.
export const uploadPhotosForIds = async (photos, queueGroup) => {
  const idsByItem = {};
  for (const [itemId, list] of Object.entries(photos || {})) {
    for (const file of list || []) {
      if (!evidenceIdByFile.has(file)) evidenceIdByFile.set(file, newClientId());
      const id = evidenceIdByFile.get(file);
      // Sending the same id again would return the existing photo; skipping it
      // just saves re-uploading the bytes.
      if (!uploadedFiles.has(file)) {
        await uploadUnattachedEvidence(file, id, queueGroup);
        uploadedFiles.add(file);
      }
      (idsByItem[itemId] ??= []).push(id);
    }
  }
  return idsByItem;
};

export const withEvidenceIds = (payload, idsByItem) => ({
  ...payload,
  responses: payload.responses.map(r =>
    idsByItem[r.checklist_item_id] ? { ...r, evidence_ids: idsByItem[r.checklist_item_id] } : r),
});
