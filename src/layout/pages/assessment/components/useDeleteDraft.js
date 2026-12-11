import { useContext, useState } from 'react';
import { deleteAssessment } from '../../../../services/assessmentServices';
import { getPendingActions, getFailedPendingActions, removePendingAction, removeKv, draftLsKey } from '../../../../utils/offlineDb';
import { groupKeyFor } from '../../../../services/sync/queueReplay';
import { DispatchContext } from '../../../../store';
import { SNACKBAR_OPEN } from '../../../../reducers';

// Drops everything this device still holds for the draft: the saved form and
// any queued rows for it (the draft-submit and its photo uploads share the
// draft's queue group), so nothing replays against a deleted assessment.
const clearLocalDraft = async (draftId) => {
  const group = `assessments:${draftId}`;
  const rows = [...await getPendingActions(), ...await getFailedPendingActions()];
  await Promise.all(rows.filter(r => groupKeyFor(r) === group).map(r => removePendingAction(r.id)));
  await removeKv(draftLsKey(draftId));
};

const useDeleteDraft = (draftId, onDeleted) => {
  const dispatch = useContext(DispatchContext);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const notify = (severity, message) =>
    dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity, message } });

  const confirmDelete = async () => {
    // Online only: a queued DELETE could replay after a queued submit for the
    // same draft, and the server would then refuse it.
    if (!navigator.onLine) {
      notify('warning', 'You are offline. Connect to the internet to delete this draft.');
      setConfirmOpen(false);
      return;
    }
    setDeleting(true);
    try {
      await deleteAssessment(draftId);
      await clearLocalDraft(draftId).catch(() => { /* server copy is gone; local leftovers are harmless */ });
      notify('success', 'Draft assessment deleted.');
      setConfirmOpen(false);
      onDeleted?.();
    } catch {
      // ApiUtils already showed the error.
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  return {
    confirmOpen,
    deleting,
    openConfirm: () => setConfirmOpen(true),
    cancelConfirm: () => setConfirmOpen(false),
    confirmDelete,
  };
};

export default useDeleteDraft;
