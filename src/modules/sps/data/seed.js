import { buildMasters } from './seedMasters';
import { buildRecords } from './seedRecords';
import { DEFAULT_SETTINGS } from '../lib/settingsDefs';
import { migrateDb } from './migrate';

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();
export const DEMO_PASSWORD = 'Password@123';

export { DEFAULT_SETTINGS } from '../lib/settingsDefs';

function user(id, empId, name, designation, division, email, contact, roles, x = {}) {
  return {
    id, empId, name, designation, division, agency: 'Bhutan Food and Drug Authority', email, contact, roles,
    status: x.status || 'ACTIVE', tradeCleared: x.tradeCleared ?? false, password: x.status === 'PENDING' ? null : DEMO_PASSWORD,
    ndiBound: x.status !== 'PENDING', createdAt: daysAgo(200), activatedAt: x.status === 'PENDING' ? null : daysAgo(190),
    lastLoginAt: x.lastLoginAt ?? daysAgo(1), lastLoginDevice: 'Chrome on Windows', knownDevices: ['Chrome on Windows'],
  };
}

export function buildSeed() {
  const masters = buildMasters();
  const users = [
    user('u1', '20190101', 'Karma Wangchuk', 'Chief Regulatory Officer', 'SPS National Enquiry Point', 'karma.w@bfda.example.bt', '17110101', ['MANAGER'], { tradeCleared: true }),
    user('u2', '20200202', 'Pema Choden', 'Deputy Chief Regulatory Officer', 'SPS National Enquiry Point', 'pema.c@bfda.example.bt', '17220202', ['MANAGER', 'FOCAL'], { tradeCleared: true }),
    user('u3', '20210303', 'Sonam Dorji', 'Regulatory Officer', 'Food Safety Division', 'sonam.d@bfda.example.bt', '17330303', ['FOCAL'], { tradeCleared: true }),
    user('u4', '20220404', 'Tashi Lhamo', 'Regulatory Officer', 'Plant Biosecurity Section', 'tashi.l@bfda.example.bt', '17440404', ['FOCAL']),
    user('u5', '20230505', 'Dechen Wangmo', 'Planning Officer', 'Planning & Policy', 'dechen.w@bfda.example.bt', '17550505', ['READONLY'], { lastLoginAt: daysAgo(120) }),
    user('u6', '20240606', 'Ugyen Tenzin', 'Assistant Regulatory Officer', 'Animal Biosecurity Section', 'ugyen.t@bfda.example.bt', '17660606', ['FOCAL'], { status: 'PENDING', lastLoginAt: null }),
  ];
  const db = {
    version: 1,
    masters,
    users,
    enquiries: [],
    followUps: [],
    reopenRequests: [],
    activationTokens: [{ token: 'DEMO-ACTIVATE-UGYEN', userId: 'u6', expiresAt: new Date(Date.now() + 48 * 3600000).toISOString(), used: false, revoked: false }],
    resetRequests: [],
    zestQueue: [],
    zestLookups: [],
    loginGuards: {},
    reportLog: [],
    audit: [],
    outbox: [{
      id: 'mail_seed', channel: 'email', at: daysAgo(0), to: 'ugyen.t@bfda.example.bt',
      subject: 'Activate your SPS-NEMS account',
      body: 'Your account was registered by the NEP Manager. Click the link to activate (valid 48 hours, single use).',
      link: '/activate/DEMO-ACTIVATE-UGYEN',
    }],
    settings: { ...DEFAULT_SETTINGS },
    session: null,
  };
  buildRecords(db);
  return migrateDb(db, { fresh: true });
}
