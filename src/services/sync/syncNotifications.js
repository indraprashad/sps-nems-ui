import { ApiUtils } from '../../utils/ApiUtils';
import { SNACKBAR_OPEN, STATE_CHANGE } from '../../reducers/index.js';

const plural = (n, one, many) => (n > 1 ? many : one);

const notify = (severity, message) => ApiUtils.dispatch?.({
    type: SNACKBAR_OPEN,
    payload: { isNotify: true, severity, message },
});

export const emptySummary = () => ({ synced: 0, dropped: 0, expired: 0, rejected: 0, failed: 0 });

export const mergeSummaries = (a, b) => Object.fromEntries(
    Object.keys(emptySummary()).map(k => [k, (a[k] ?? 0) + (b[k] ?? 0)])
);

export const hasNotices = (s) => Object.keys(emptySummary()).some(k => s[k] > 0);

export const notifySyncSummary = ({ synced, dropped, expired, rejected, failed }) => {
    if (dropped > 0) {
        notify('error', `${dropped} offline action${plural(dropped, '', 's')} from a different account on this device ${plural(dropped, 'was', 'were')} discarded.`);
    }
    if (expired > 0) {
        notify('error', `${expired} offline action${plural(expired, '', 's')} ${plural(expired, 'was', 'were')} queued too long and won't be retried automatically. Please redo ${plural(expired, 'it', 'them')}.`);
    }
    if (synced > 0) {
        notify('success', `${synced} offline action${plural(synced, '', 's')} synced successfully.`);
        ApiUtils.dispatch?.({ type: STATE_CHANGE, payload: { change: !ApiUtils.state?.commonUpdate?.change } });
    }
    if (failed > 0) {
        notify('warning', `${failed} offline action${plural(failed, '', 's')} couldn't sync yet. ${plural(failed, 'It', 'They')} will retry automatically.`);
    }
    // Fires once, right when an action is quarantined — not on every retry
    // cycle, since it's excluded from getPendingActions afterwards.
    if (rejected > 0) {
        notify('error', `${rejected} offline action${plural(rejected, '', 's')} could not be saved (rejected by the server) and won't be retried automatically. Please redo ${plural(rejected, 'it', 'them')}.`);
    }
};
