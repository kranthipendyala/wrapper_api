// In-process TTL cache for the large per-conference Elasticsearch documents.
//
// Both the list views (?view=list) and the by-slug / program detail lookups pull
// the ENTIRE per-conference document — e.g. the ~2.3MB `cdbms_speakers_info` /
// `cdbms_scientific_sessions` doc — via a single cross-region ES `get`, then
// filter in JS. Crawlers hit many slugs under the SAME conference id, so without
// caching each hit is a fresh 2.3MB Bangalore->iad1 read. That is the source of
// the production 500s, 8s CMS timeouts and TLS-reset storms: many concurrent
// warm-Lambda invocations each holding a slow cross-region read.
//
// This memoizes the raw getById result per (index,id) for a short TTL. On a warm
// Vercel Lambda it collapses N reads for one conference into 1. It also dedupes
// concurrent in-flight fetches (thundering-herd guard), so a burst of
// simultaneous requests for one conference triggers a single ES read.
//
// Data-shape-neutral: callers get the exact same object getById returned, just
// possibly served from memory — every conference site keeps getting identical
// responses. Only successful reads are cached; errors (including ES 404) are
// never cached, so a transient failure or a missing id is never pinned.
//
// TTL defaults to 120s to match the CDN `s-maxage=120` in middleware/cacheControl
// — the same staleness window the platform already tolerates.

const TTL_MS = Number(process.env.ES_DOC_CACHE_TTL_MS) || 120000;

const cache = new Map();     // key -> { value, expiresAt }
const inFlight = new Map();  // key -> Promise (dedupes concurrent fetches)

// Memoize `fetchFn()` under `key`. Returns a Promise that resolves to the cached
// value if fresh, joins an in-flight fetch if one is running, or performs (and
// caches) a new fetch otherwise. Rejections propagate unchanged and are NOT
// cached.
function getCached(key, fetchFn) {
  const fresh = cache.get(key);
  if (fresh && fresh.expiresAt > Date.now()) {
    return Promise.resolve(fresh.value);
  }

  const pending = inFlight.get(key);
  if (pending) return pending;

  const p = Promise.resolve()
    .then(fetchFn)
    .then((value) => {
      cache.set(key, { value, expiresAt: Date.now() + TTL_MS });
      return value;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, p);
  return p;
}

// Exposed for tests / manual invalidation; not used on the hot path.
function clear() {
  cache.clear();
  inFlight.clear();
}

module.exports = { getCached, clear, TTL_MS };
