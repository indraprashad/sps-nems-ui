import { audit, sendTemplate } from '../lib/audit';
import { deviceId } from '../lib/device';
import { nowIso, passwordIssues, uid, CommitError } from '../lib/utils';
import { findZest } from '../data/zest';

const code6 = () => String(Math.floor(100000 + Math.random() * 900000));
const SAME_MSG = 'If the Employee ID and email match an account, a reset code has been sent to the registered email.';

const cfg = (db) => ({
  windowMs: (db.settings.resetWindowMinutes ?? 15) * 60000,
  perAccount: db.settings.resetPerAccountLimit ?? 3,
  perSource: db.settings.resetPerSourceLimit ?? 5,
  codeMs: (db.settings.resetCodeMinutes ?? 30) * 60000,
});

/** Step 1 — same message whether or not details match; limited per account AND per source device (FRD 5.2.3.2 BL17). */
export function requestReset(db, _actor, empId, email) {
  const { windowMs, perAccount, perSource } = cfg(db);
  const source = deviceId();
  const inWindow = db.resetRequests.filter((r) => Date.now() - new Date(r.at).getTime() < windowMs);
  const byAccount = inWindow.filter((r) => r.empId === empId).length;
  const bySource = inWindow.filter((r) => r.source === source).length;
  if (byAccount >= perAccount || bySource >= perSource) {
    audit(db, null, 'RESET_RATE_LIMITED', 'password',
      `Employee ID ${empId} from ${source} (${byAccount >= perAccount ? 'per-account' : 'per-source'} limit)`);
    return SAME_MSG;
  }
  const user = db.users.find((u) => u.empId === empId && u.email.toLowerCase() === email.trim().toLowerCase());
  const req = { id: uid('rr'), empId, at: nowIso(), source, matched: !!user, code: null, otp: null, used: false };
  db.resetRequests.push(req);
  audit(db, null, 'RESET_REQUESTED', 'password', `Employee ID ${empId}`);
  if (user && user.status === 'ACTIVE') {
    req.code = code6();
    sendTemplate(db, 'RESET_CODE', user.email, { code: req.code, minutes: db.settings.resetCodeMinutes ?? 30 });
  }
  return SAME_MSG;
}

const latest = (db, empId) =>
  [...db.resetRequests].reverse().find((r) => r.empId === empId && r.code && !r.used);

/** Second factor option B — OTP to ZESt-registered mobile (FRD 5.2.3.2 BL16). */
export function sendResetOtp(db, _actor, empId) {
  const req = latest(db, empId);
  const z = findZest(empId);
  if (!req || !z) throw new Error('Request a reset code first.');
  req.otp = code6();
  const sms = sendTemplate(db, 'RESET_OTP', z.mobile, { otp: req.otp });
  if (sms.status !== 'sent') return 'The SMS gateway is unavailable. The OTP will be retried; you can use Bhutan NDI instead.';
  return `OTP sent to the mobile registered in ZESt (••••${z.mobile.slice(-2)}).`;
}

export function completeReset(db, _actor, { empId, code, factor, factorValue, password, confirm }) {
  const req = latest(db, empId);
  if (!req || req.code !== code.trim() || Date.now() - new Date(req.at).getTime() > cfg(db).codeMs)
    throw new Error('The reset code is invalid or has expired.');
  const factorOk = factor === 'NDI' ? factorValue === empId : !!req.otp && factorValue.trim() === req.otp;
  if (!factorOk) {
    audit(db, null, 'RESET_MFA_FAILED', 'password', `${empId} via ${factor}`);
    throw new CommitError('Second-factor verification failed.');
  }
  const issues = passwordIssues(password);
  if (issues.length) throw new Error(`Password needs ${issues.join(', ')}.`);
  if (password !== confirm) throw new Error('Passwords do not match.');
  const user = db.users.find((u) => u.empId === empId);
  if (user.roles.includes('MANAGER')) throw new Error('Manager accounts sign in with Bhutan NDI only; no password is used.');
  user.password = password;
  req.used = true;
  if (db.session?.userId === user.id) db.session = null;
  audit(db, user, 'PASSWORD_RESET', 'password', `Factor used: ${factor === 'NDI' ? 'Bhutan NDI proof' : 'SMS OTP'}; all sessions ended`);
  sendTemplate(db, 'PASSWORD_CHANGED', user.email);
}
