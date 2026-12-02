// Small cache for API answers. The data is fresh for 1 minute.
const CACHE_TTL = 60 * 1000;
const cache = new Map();

// The promise is cached (not the data), so two parallel requests with the same key
// share one call instead of sending two requests.
export function getCached(key, load) {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.time < CACHE_TTL) return entry.promise;

  const promise = load();
  cache.set(key, { promise, time: Date.now() });
  // do not keep failed requests in the cache
  promise.catch(() => cache.delete(key));
  return promise;
}

// Cache invalidation: remove the cached answers that are not true anymore
export function invalidate(key) {
  cache.delete(key);
}

export function invalidatePrefix(prefix) {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}
