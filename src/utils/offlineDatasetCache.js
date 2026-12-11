import { getDb, endpointGroup } from './offlineDbCore.js';

export const MAX_DATASET_RECORDS = 1000;
const MAX_DATASET_GROUPS_PER_ENDPOINT = 20;

export const getDataset = async (key) => {
    try {
        const db = await getDb();
        const entry = await db.get('datasetCache', key);
        return entry ? entry.records : null;
    } catch {
        return null;
    }
};

export const getDatasetMeta = async (key) => {
    try {
        const db = await getDb();
        const entry = await db.get('datasetCache', key);
        return entry ? { fetchedAt: entry.fetchedAt } : null;
    } catch {
        return null;
    }
};

export const putDataset = async (key, records) => {
    try {
        const db = await getDb();
        await db.put('datasetCache', {
            key,
            records: records.slice(0, MAX_DATASET_RECORDS),
            fetchedAt: Date.now(),
        });

        const group = endpointGroup(key);
        const all = await db.getAllFromIndex('datasetCache', 'fetchedAt');
        const matching = all.filter(entry => endpointGroup(entry.key) === group);
        if (matching.length <= MAX_DATASET_GROUPS_PER_ENDPOINT) return;
        const toEvict = matching
            .sort((a, b) => a.fetchedAt - b.fetchedAt)
            .slice(0, matching.length - MAX_DATASET_GROUPS_PER_ENDPOINT);
        await Promise.all(toEvict.map(entry => db.delete('datasetCache', entry.key)));
    } catch {
        // Best effort: a failed cache write only means less data offline.
    }
};
