const envInt = (name, fallback) => {
    const value = Number.parseInt(import.meta.env?.[name], 10);
    return Number.isFinite(value) && value > 0 ? value : fallback;
};

// Every value can be overridden per deployment through a VITE_SYNC_* env var,
// e.g. VITE_SYNC_UPLOAD_CONCURRENCY=1 for a server that struggles under load.
export const SYNC_CONFIG = {
    // Parallel request lanes when replaying the offline queue. Rows for the
    // same record always replay one after another regardless of this value.
    uploadConcurrency: envInt('VITE_SYNC_UPLOAD_CONCURRENCY', 2),
    // Records replayed between checks for connectivity / an open assessment form.
    batchSize: envInt('VITE_SYNC_BATCH_SIZE', 10),
    // Random wait after the browser reports it is back online, so a whole
    // district of officers reconnecting together doesn't hit the server at once.
    reconnectJitterMinMs: envInt('VITE_SYNC_RECONNECT_JITTER_MIN_MS', 2000),
    reconnectJitterMaxMs: envInt('VITE_SYNC_RECONNECT_JITTER_MAX_MS', 30000),
    bootJitterMaxMs: envInt('VITE_SYNC_BOOT_JITTER_MAX_MS', 8000),
    // Fallback for missed 'online' events; only fires while rows are pending.
    pollIntervalMs: envInt('VITE_SYNC_POLL_INTERVAL_MS', 60000),
    // Backoff between whole sync runs after the server was unreachable.
    runBackoffBaseMs: envInt('VITE_SYNC_RUN_BACKOFF_BASE_MS', 5000),
    runBackoffMaxMs: envInt('VITE_SYNC_RUN_BACKOFF_MAX_MS', 5 * 60 * 1000),
    // Backoff for a single row the server keeps failing (5xx/429/408).
    rowBackoffBaseMs: envInt('VITE_SYNC_ROW_BACKOFF_BASE_MS', 30000),
    rowBackoffMaxMs: envInt('VITE_SYNC_ROW_BACKOFF_MAX_MS', 30 * 60 * 1000),
    // Quick in-request retries for a 5xx/429/408 before giving up on the row this run.
    requestRetries: envInt('VITE_SYNC_REQUEST_RETRIES', 2),
    requestRetryBaseMs: envInt('VITE_SYNC_REQUEST_RETRY_BASE_MS', 1000),
    healthTimeoutMs: envInt('VITE_SYNC_HEALTH_TIMEOUT_MS', 5000),
    lockLeaseMs: envInt('VITE_SYNC_LOCK_LEASE_MS', 2 * 60 * 1000),
};

export const IDEMPOTENCY_HEADER = 'Idempotency-Key';
