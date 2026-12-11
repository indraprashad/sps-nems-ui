import { route, MockError } from '../router';
import { db, save } from '../db';
import { DEFAULT_USERNAME } from '../seed/users';
import { newId } from '../seed/rng';
import { paginate, includesCI } from '../lib/serialize';
import { DZONGKHAGS } from '../seed/geo';
import { audit } from '../lib/session';

const b64url = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

// Unsigned JWT-shaped token: the UI only reads the role claim from it.
const tokenFor = (user) => `${b64url({ alg: 'none', typ: 'JWT' })}.${b64url({
    sub: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) + 86400 * 30,
})}.mock`;

const tokenResponse = (user) => ({
    token: tokenFor(user),
    refresh_token: `refresh.${user.id}.${newId()}`,
    is_first_login: false,
    user: {
        id: user.id, name: user.full_name, email: user.email, role: user.role,
        dzongkhag: user.dzongkhag ?? '', office: user.office ?? '', phone: user.phone ?? '',
        status: user.is_active ? 'active' : 'inactive', created_at: user.created_at, updated_at: user.updated_at,
    },
});

// Any password works. An unknown username signs in as Mr. Indra Adhikari.
route('POST', '/auth/login', ({ body }) => {
    const name = String(body?.username ?? '').trim().toLowerCase();
    const user = db.users.find(u => u.username === name || u.email === name || u.employee_id?.toLowerCase() === name)
        ?? db.users.find(u => u.username === DEFAULT_USERNAME);
    if (!user.is_active) throw new MockError(200, 'This account is deactivated.');
    audit('LOGIN', user);
    return tokenResponse(user);
});

route('POST', '/auth/refresh', ({ body }) => {
    const userId = String(body?.refresh_token ?? '').split('.')[1];
    const user = db.users.find(u => u.id === userId);
    if (!user) throw new MockError(200, 'Refresh token rejected');
    return tokenResponse(user);
});

route('POST', '/auth/logout', ({ user }) => { if (user) audit('LOGOUT', user); return null; });
route('POST', '/auth/forgot-password', () => null);
route('POST', '/auth/reset-password', () => null);
route('PATCH', '/users/me/password', ({ user }) => { audit('PASSWORD_CHANGED', user); return null; });

route('GET', '/users', ({ query }) => {
    const list = db.users.filter(u =>
        (!query.role || u.role === query.role)
        && (query.is_active === undefined || query.is_active === '' || String(u.is_active) === String(query.is_active))
        && (includesCI(u.full_name, query.search) || includesCI(u.username, query.search) || includesCI(u.email, query.search)));
    return paginate(list, query);
});

const findUser = (id) => {
    const u = db.users.find(x => x.id === id);
    if (!u) throw new MockError(404, 'User not found');
    return u;
};

route('GET', '/users/:id', ({ params }) => findUser(params.id));

route('POST', '/users', ({ body, user }) => {
    if (db.users.some(u => u.username === body.username)) throw new MockError(409, 'Username already exists');
    const now = new Date().toISOString();
    const created = { id: newId(), employee_id: null, dzongkhag: null, office: null, phone: null, ...body, is_active: true, created_at: now, updated_at: now };
    db.users.push(created);
    audit('USER_CREATED', user, { target: created.username });
    save();
    return created;
});

route('PATCH', '/users/:id', ({ params, body, user }) => {
    const u = findUser(params.id);
    if (body.role && body.role !== u.role) audit('ROLE_CHANGED', user, { target: u.username, from: u.role, to: body.role });
    Object.assign(u, body, { updated_at: new Date().toISOString() });
    audit('USER_UPDATED', user, { target: u.username });
    save();
    return u;
});

route('DELETE', '/users/:id', ({ params, user }) => {
    const u = findUser(params.id);
    u.is_active = false;
    audit('USER_DEACTIVATED', user, { target: u.username });
    save();
    return u;
});

const accessOut = (id) => ({
    user_id: id,
    dzongkhags: (db.dzongkhagAccess[id] ?? []).map(dzId => DZONGKHAGS.find(d => d.id === dzId)).filter(Boolean)
        .map(d => ({ id: d.id, name: d.name })),
});
route('GET', '/users/:id/dzongkhags', ({ params }) => accessOut(params.id));
route('PUT', '/users/:id/dzongkhags', ({ params, body }) => {
    db.dzongkhagAccess[params.id] = body?.dzongkhag_ids ?? [];
    save();
    return accessOut(params.id);
});

route('GET', '/citizens/:cid', ({ params }) => {
    const farm = db.farms.find(f => f.profile.owner_cid === params.cid);
    if (farm) {
        return {
            cid: params.cid, full_name: farm.profile.owner_name, cid_verified: true,
            dzongkhag_name: farm.location.dzongkhag, gewog_name: farm.location.gewog, village_name: farm.location.village,
            dzongkhag_id: farm.dzongkhag_id, gewog_id: farm.gewog_id, village_id: farm.village_id,
            message: 'Citizen found (demo data)',
        };
    }
    if (!/^\d{11}$/.test(params.cid)) throw new MockError(200, 'CID must be 11 digits');
    return { cid: params.cid, full_name: 'Demo Citizen', cid_verified: true, message: 'Citizen found (demo data)' };
});
