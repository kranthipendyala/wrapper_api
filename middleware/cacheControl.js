// CDN cache headers for PUBLIC, read-only content endpoints.
//
// This does NOT change the response body in any way — every conference site
// receives byte-for-byte the same data as before. It only adds an HTTP header
// telling the shared CDN (Vercel edge) that it MAY reuse a GET response for a
// short window, and MAY serve the last good copy while Elasticsearch is being
// revalidated. Net effect: read endpoints survive an ES outage (serve stale)
// instead of returning 504, and repeated bot/crawler hits stop costing a full
// function execution each.
//
// IMPORTANT: the header is attached ONLY to successful (2xx) GET responses.
// Errors (401/404/5xx) are never cached — otherwise a transient ES failure or
// an auth denial could get pinned at the CDN and served to every sister site.
//
//   s-maxage=120            -> CDN treats the response as fresh for 120s
//   stale-while-revalidate  -> CDN may serve a stale copy for up to 1 day
//                              while it fetches a fresh one in the background
//
// The only observable difference for any site: a CMS content edit becomes
// visible up to ~120s later instead of instantly. No field/shape changes.
module.exports = function publicReadCache(req, res, next) {
  if (req.method !== 'GET') return next();

  // Patch writeHead so we decide based on the FINAL status code, set at the
  // moment headers are flushed (same technique the `on-headers` package uses).
  const originalWriteHead = res.writeHead;
  res.writeHead = function (...args) {
    const statusCode = typeof args[0] === 'number' ? args[0] : res.statusCode;
    if (statusCode >= 200 && statusCode < 300 && !res.getHeader('Cache-Control')) {
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=86400');
    }
    return originalWriteHead.apply(this, args);
  };

  next();
};
