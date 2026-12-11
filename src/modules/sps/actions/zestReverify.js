import { audit, alertManagersTpl } from '../lib/audit';
import { daysSince } from '../lib/utils';
import { findZest } from '../data/zest';

const REASON = { separated: 'separation', transferred: 'transfer out', long_leave: 'long leave' };

/** Re-verification against ZESt (FRD 5.2.2.2 BL19, BL22) — run by the scheduler (lib/scheduler) or on demand. */
export function runZestReverify(db, actor) {
  if (!db.settings.zestAvailable) throw new Error('ZESt is unavailable. Re-verification will retry on the next schedule.');
  const summary = { checked: 0, updated: 0, suspended: 0, disabled: 0 };
  db.users.filter((u) => u.status === 'ACTIVE').forEach((u) => {
    summary.checked += 1;
    const z = findZest(u.empId);
    if (z && (z.name !== u.name || z.designation !== u.designation || z.division !== u.division)) {
      const before = { name: u.name, designation: u.designation, division: u.division };
      Object.assign(u, { name: z.name, designation: z.designation, division: z.division, agency: z.agency });
      summary.updated += 1;
      audit(db, null, 'ZEST_PROFILE_SYNC', 'user', u.empId, before, { name: u.name, designation: u.designation, division: u.division });
    }
    if (!z || z.zestStatus !== 'active') {
      u.status = 'SUSPENDED';
      summary.suspended += 1;
      const why = REASON[z?.zestStatus] || 'not found in ZESt';
      audit(db, null, 'USER_SUSPENDED', 'user', `${u.name}: ${why}`);
      alertManagersTpl(db, 'ACCOUNT_SUSPENDED_ALERT', { name: u.name, empId: u.empId, reason: why });
      return;
    }
    if (u.lastLoginAt && daysSince(u.lastLoginAt) >= db.settings.inactiveDisableDays) {
      u.status = 'INACTIVE';
      summary.disabled += 1;
      audit(db, null, 'USER_DISABLED_UNUSED', 'user', `${u.name}: not used for ${daysSince(u.lastLoginAt)} days`);
    }
  });
  db.jobs = { ...db.jobs, zestLastRun: new Date().toISOString(), zestLastSummary: summary };
  audit(db, actor, 'ZEST_REVERIFY_RUN', 'zest',
    `Checked ${summary.checked}: ${summary.updated} updated, ${summary.suspended} suspended, ${summary.disabled} disabled`, null, summary);
  return summary;
}
