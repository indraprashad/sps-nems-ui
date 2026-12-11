import { useEffect, useRef, useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle, AlertTriangle, XCircle, X } from 'lucide-react';
import { getFailedPendingActions, removePendingAction } from '../../utils/offlineDb';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useSyncStatus } from '../../hooks/useSyncStatus';

const formatTime = (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const formatLastSync = (ts) => (ts ? ` Last synced ${new Date(ts).toLocaleDateString() === new Date().toLocaleDateString() ? formatTime(ts) : new Date(ts).toLocaleString()}.` : '');

const OfflineBanner = () => {
    const isOnline = useOnlineStatus();
    const { phase, pending: pendingCount, failed: failedCount, lastSuccessAt, nextAttemptAt } = useSyncStatus();
    const isSyncing = phase === 'syncing';
    const [failedActions, setFailedActions] = useState([]);
    const [justReconnected, setJustReconnected] = useState(false);
    const prevOnlineRef = useRef(isOnline);

    useEffect(() => {
        let ignore = false;
        getFailedPendingActions().then(rows => { if (!ignore) setFailedActions(rows); });
        return () => { ignore = true; };
    }, [failedCount]);

    useEffect(() => {
        const wasOnline = prevOnlineRef.current;
        prevOnlineRef.current = isOnline;
        if (!wasOnline && isOnline) {
            setJustReconnected(true);
            const timer = setTimeout(() => setJustReconnected(false), 4000);
            return () => clearTimeout(timer);
        }
        if (!isOnline) setJustReconnected(false);
    }, [isOnline]);

    const dismissFailed = async () => {
        await Promise.all(failedActions.map(a => removePendingAction(a.id)));
        setFailedActions([]);
    };

    const failedBanner = failedActions.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-2 text-sm bg-red-50 border-b border-red-200 text-red-800">
            <XCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">
                {failedActions.length} action{failedActions.length > 1 ? 's' : ''} could not be saved and won&apos;t retry automatically. Please redo {failedActions.length > 1 ? 'them' : 'it'}.
            </span>
            <button
                onClick={dismissFailed}
                aria-label="Dismiss"
                className="shrink-0 p-1 rounded-full hover:bg-red-100"
            >
                <X className="w-3.5 h-3.5" />
            </button>
        </div>
    );

    let statusBanner = null;

    if (isOnline && justReconnected && pendingCount === 0) {
        statusBanner = (
            <div className="flex items-center gap-2 px-4 py-2 text-sm bg-green-50 border-b border-green-200 text-green-800">
                <CheckCircle className="w-4 h-4 shrink-0" />
                Back online. All changes synced.
            </div>
        );
    } else if (isOnline && isSyncing && pendingCount > 0) {
        statusBanner = (
            <div className="flex items-center gap-2 px-4 py-2 text-sm bg-yellow-50 border-b border-yellow-200 text-yellow-800">
                <RefreshCw className="w-4 h-4 shrink-0 animate-spin" />
                Syncing {pendingCount} pending action{pendingCount > 1 ? 's' : ''}&hellip;
            </div>
        );
    } else if (isOnline && pendingCount > 0) {
        statusBanner = (
            <div className="flex items-center gap-2 px-4 py-2 text-sm bg-orange-50 border-b border-orange-200 text-orange-800">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {pendingCount} action{pendingCount > 1 ? 's' : ''} waiting to sync.
                {nextAttemptAt ? ` Next try around ${formatTime(nextAttemptAt)}.` : ' Will retry automatically.'}
                {formatLastSync(lastSuccessAt)}
            </div>
        );
    } else if (!isOnline) {
        statusBanner = (
            <div className="flex items-center gap-2 px-4 py-2 text-sm bg-red-50 border-b border-red-200 text-red-800">
                <WifiOff className="w-4 h-4 shrink-0" />
                You are offline. Data is served from cache and writes are queued.
                {pendingCount > 0 && (
                    <span className="ml-1 font-medium">
                        ({pendingCount} action{pendingCount > 1 ? 's' : ''} queued)
                    </span>
                )}
            </div>
        );
    }

    if (!statusBanner && !failedBanner) return null;

    return (
        <>
            {statusBanner}
            {failedBanner}
        </>
    );
};

export default OfflineBanner;
