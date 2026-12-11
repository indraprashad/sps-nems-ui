import { buildUsers } from './seed/users';
import { buildFarms } from './seed/farms';
import { buildDomains, buildChecklistItems, DEFAULT_SCORING_CONFIG } from './seed/checklist';
import { seedAssessments } from './seed/assessments';
import { seedActivity } from './seed/activity';

// The whole mock backend lives in one object, saved to localStorage so that
// what you create or edit survives a reload. Evidence photo blobs stay in
// memory only (localStorage can't hold them).
const STORAGE_KEY = 'bfda-mock-db-v1';

const seed = () => {
    const db = {
        users: buildUsers(),
        farms: buildFarms(),
        domains: buildDomains(),
        items: buildChecklistItems(),
        scoringConfig: DEFAULT_SCORING_CONFIG,
        assessments: [],
        ncs: [],
        evidence: [],
        notifications: [],
        auditLogs: [],
        dzongkhagAccess: {},
    };
    seedAssessments(db);
    seedActivity(db);
    return db;
};

const load = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
    } catch { /* fall through to a fresh seed */ }
    return seed();
};

export const db = load();
export const blobs = new Map(); // evidence id -> Blob

let saveTimer = null;
export const save = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        } catch { /* storage full or blocked: keep working in memory */ }
    }, 200);
};

export const resetMockDb = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    window.location.reload();
};

if (typeof window !== 'undefined') window.resetBfdaDemoData = resetMockDb;
