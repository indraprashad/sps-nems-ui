import { audit } from '../lib/audit';
import { can } from '../lib/permissions';

/** Revealing a masked email/contact is allowed for user managers and is audited (NFR 1.2.2e, 1.2.4a). */
export function revealContact(db, actor, userId) {
  if (!can(actor, 'users')) throw new Error('You are not authorised to view full contact details.');
  const u = db.users.find((x) => x.id === userId);
  if (!u) throw new Error('User not found.');
  audit(db, actor, 'CONTACT_REVEALED', 'user', `${u.name} (${u.empId})`);
}
