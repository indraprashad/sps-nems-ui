import { db, save } from '../db';
import { newId } from '../seed/rng';

// The caller, from the Bearer token's `sub` claim.
export const userFromAuthHeader = (headers) => {
    const auth = headers?.Authorization ?? headers?.authorization ?? (typeof headers?.get === 'function' ? headers.get('Authorization') : null);
    const token = String(auth ?? '').replace(/^Bearer\s+/i, '');
    try {
        const part = token.split('.')[1];
        const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
        const sub = JSON.parse(atob(b64)).sub;
        return db.users.find(u => u.id === sub) ?? null;
    } catch {
        return null;
    }
};

export const audit = (eventType, user, details = null) => {
    db.auditLogs.unshift({
        id: newId(), event_type: eventType, user_id: user?.id ?? null, username: user?.username ?? null,
        ip_address: '127.0.0.1', device_id: null, details, created_at: new Date().toISOString(),
    });
    save();
};
