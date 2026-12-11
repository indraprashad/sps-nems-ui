import { useEffect, useState } from 'react';
import { getSyncStatus, subscribeSyncStatus } from '../services/sync/syncStatus.js';

// { phase, pending, failed, lastSuccessAt, lastAttemptAt, nextAttemptAt, lastError }
export const useSyncStatus = () => {
    const [status, setStatus] = useState(getSyncStatus());
    useEffect(() => subscribeSyncStatus(setStatus), []);
    return status;
};
