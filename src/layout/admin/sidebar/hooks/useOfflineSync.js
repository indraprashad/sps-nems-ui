import { useState } from 'react';
import { syncOfflineData } from '../../../../services/datasetSync.js';
import { syncNow } from '../../../../services/sync/syncManager.js';
import { withSyncLock } from '../../../../services/sync/syncLock.js';
import { SNACKBAR_OPEN } from '../../../../reducers';

const notify = (dispatch, severity, message) =>
  dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity, message } });

// Sidebar "Sync Offline": uploads anything queued, then downloads everything
// needed in the field. progress is { done, total } requests while it runs.
const useOfflineSync = (dispatch) => {
  const [syncingOffline, setSyncingOffline] = useState(false);
  const [progress, setProgress] = useState(null);

  const handleSyncOffline = async () => {
    if (!navigator.onLine) {
      notify(dispatch, 'warning', 'You are offline. Connect to the internet to sync data for offline use.');
      return;
    }
    setSyncingOffline(true);
    setProgress({ done: 0, total: 0 });
    try {
      await syncNow();
      // One bulk download per device at a time, even with several tabs open.
      const { ran, value: r } = await withSyncLock('bfda-sync-download', () => syncOfflineData(setProgress));
      if (!ran) {
        notify(dispatch, 'info', 'Offline data is already syncing in another tab.');
        return;
      }
      const message = `Offline data ready: ${r.dzongkhags} dzongkhags, ${r.gewogs} gewogs, ${r.villages} villages, ${r.farms} farms, ${r.assessments} assessments, ${r.evidencePhotos} evidence photos.`;
      notify(dispatch, r.failed > 0 ? 'warning' : 'success', r.failed > 0 ? `${message} Some data failed to sync — try again.` : message);
    } catch {
      notify(dispatch, 'error', 'Failed to sync data for offline use.');
    } finally {
      setSyncingOffline(false);
      setProgress(null);
    }
  };

  return { syncingOffline, progress, handleSyncOffline };
};

export default useOfflineSync;
