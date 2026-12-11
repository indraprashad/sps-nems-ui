import { audit, alertManagers, redeliver } from './audit';
import { nowIso } from './utils';
import { runZestReverify } from '../actions/zestReverify';
import { processZestQueue } from '../actions/users';
import { createNoResponseReview, previousMonth } from '../actions/reviews';

/**
 * Background jobs, simulated in the browser while SPS-NEMS is open (a server cron in production):
 * ZESt availability monitor, scheduled re-verification (FRD BL19/BL22), automatic retry of queued
 * registrations (BL21), outbox retries, and the monthly no-response closure review (5.4.2 BL21).
 * Missed runs are caught up when the app is next opened.
 */
const DAY = 86400000;
export const periodMs = (db) => (db.settings.zestRecheck === 'daily' ? DAY : 7 * DAY);

export const nextZestRun = (db) => {
  const last = db.jobs?.zestLastRun;
  return last ? new Date(new Date(last).getTime() + periodMs(db)) : new Date();
};

const lastZestStatus = (db) => db.zestStatusLog?.[0]?.available;
const due = (iso) => !iso || new Date(iso) <= new Date();

export function jobsDue(db) {
  if (!db.jobs) return false;
  if (lastZestStatus(db) !== db.settings.zestAvailable) return true;
  if (db.settings.zestAvailable && nextZestRun(db) <= new Date()) return true;
  if (db.settings.zestAvailable && db.zestQueue.some((q) => due(q.nextRetryAt))) return true;
  if (db.outbox.some((m) => m.status === 'retry' && due(m.nextRetryAt))) return true;
  return !db.noResponseReviews.some((r) => r.month === previousMonth());
}

/** Runs every job that is due. Safe to call often; does nothing when nothing is due. */
export function runScheduledJobs(db) {
  db.jobs.lastTick = nowIso();

  if (lastZestStatus(db) !== db.settings.zestAvailable) {
    db.zestStatusLog.unshift({ at: nowIso(), available: db.settings.zestAvailable });
    db.zestStatusLog = db.zestStatusLog.slice(0, 50);
    audit(db, null, db.settings.zestAvailable ? 'ZEST_AVAILABLE' : 'ZEST_UNAVAILABLE', 'zest', 'Availability monitor');
    if (!db.settings.zestAvailable) alertManagers(db, 'ZESt is unavailable', 'User registrations are being queued and will be retried automatically.');
  }

  if (db.settings.zestAvailable) {
    if (nextZestRun(db) <= new Date()) {
      try {
        runZestReverify(db, null);
        db.jobs.zestLastError = null;
      } catch (e) {
        db.jobs.zestLastError = e.message;
        db.jobs.zestLastRun = nowIso(); // don't retry every minute; wait for the next period
      }
    }
    const done = processZestQueue(db, true);
    if (done) audit(db, null, 'REGISTRATION_QUEUE_PROCESSED', 'zest', `${done} queued registration(s) completed`);
  }

  db.outbox.filter((m) => m.status === 'retry' && due(m.nextRetryAt)).forEach((m) => redeliver(db, m));

  if (!db.noResponseReviews.some((r) => r.month === previousMonth())) createNoResponseReview(db, null, previousMonth());
}
