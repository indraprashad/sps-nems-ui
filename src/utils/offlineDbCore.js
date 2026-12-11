import { openDB, deleteDB } from 'idb';

const DB_NAME = 'bfda-offline';
const DB_VERSION = 3;

let dbPromise = null;

export const getDb = () => {
    if (!dbPromise) {
        dbPromise = openDB(DB_NAME, DB_VERSION, {
            upgrade(db, oldVersion, _newVersion, transaction) {
                if (!db.objectStoreNames.contains('apiCache')) {
                    const store = db.createObjectStore('apiCache', { keyPath: 'key' });
                    store.createIndex('timestamp', 'timestamp');
                } else if (oldVersion < 2) {
                    transaction.objectStore('apiCache').createIndex('timestamp', 'timestamp');
                }
                if (!db.objectStoreNames.contains('pendingActions')) {
                    const store = db.createObjectStore('pendingActions', {
                        keyPath: 'id',
                        autoIncrement: true,
                    });
                    store.createIndex('timestamp', 'timestamp');
                }
                if (!db.objectStoreNames.contains('kvStore')) {
                    db.createObjectStore('kvStore', { keyPath: 'key' });
                }
                if (!db.objectStoreNames.contains('datasetCache')) {
                    const store = db.createObjectStore('datasetCache', { keyPath: 'key' });
                    store.createIndex('fetchedAt', 'fetchedAt');
                }
            },
            // Another tab is deleting the database (logout) or upgrading it:
            // let go of our connection so that isn't blocked, and reopen lazily.
            blocking() {
                dbPromise?.then(db => db.close()).catch(() => { });
                dbPromise = null;
            },
            terminated() {
                dbPromise = null;
            },
        });
    }
    return dbPromise;
};

const DELETE_TIMEOUT_MS = 3000;

// Drops the whole offline database (all stores, the database itself) - used on
// sign-out so nothing the user cached survives on the device. Other tabs close
// their connection via `blocking` above; the timeout keeps a tab that can't
// (e.g. frozen in the background) from hanging the sign-out.
export const deleteOfflineDb = async () => {
    const open = dbPromise;
    dbPromise = null;
    if (open) await open.then(db => db.close()).catch(() => { });
    let timer;
    try {
        await Promise.race([
            deleteDB(DB_NAME),
            new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('deleteDB timed out')), DELETE_TIMEOUT_MS); }),
        ]);
    } finally {
        clearTimeout(timer);
    }
};

// Whether the offline database exists, without creating it (opening it would).
// Browsers without indexedDB.databases() report true so callers stay on the
// safe side and run their usual work.
export const offlineDbExists = async () => {
    try {
        if (typeof indexedDB?.databases !== 'function') return true;
        return (await indexedDB.databases()).some(d => d.name === DB_NAME);
    } catch {
        return true;
    }
};

export const endpointGroup = (key) => {
    const path = key.split('?')[0];
    return path
        .split('/')
        .filter(seg => seg && !/^[0-9a-fA-F-]{6,}$/.test(seg) && !/^\d+$/.test(seg))
        .join('/');
};
