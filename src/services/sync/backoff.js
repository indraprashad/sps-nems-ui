export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const randomBetween = (min, max, random = Math.random) =>
    min + Math.floor(random() * Math.max(0, max - min));

// Exponential backoff with "equal jitter": the wait doubles per attempt up to
// maxMs, and a random half of it is added so retries from many devices spread
// out instead of arriving in lockstep.
export const backoffDelay = (attempt, baseMs, maxMs, random = Math.random) => {
    const cap = Math.min(maxMs, baseMs * 2 ** Math.max(0, attempt));
    return Math.floor(cap / 2 + random() * (cap / 2));
};
