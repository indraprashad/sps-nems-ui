import { useEffect } from 'react';
import { pauseSyncForForm } from '../services/sync/syncManager.js';

// Keeps background sync from interrupting an officer filling in an
// assessment: while mounted, sync runs quietly at low concurrency, leaves
// this draft's own queued rows alone, and holds its notifications until the
// form closes.
export const useSyncPause = (draftId = null) => {
    useEffect(() => pauseSyncForForm(draftId), [draftId]);
};
