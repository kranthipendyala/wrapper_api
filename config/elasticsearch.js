const { Client } = require('@elastic/elasticsearch');

const client = new Client({
  node: process.env.ELASTICSEARCH_NODE,
  auth: {
    username: process.env.ELASTICSEARCH_USERNAME,
    password: process.env.ELASTICSEARCH_PASSWORD
  },
  tls: {
    rejectUnauthorized: false
  },
  // Fail fast instead of hanging until Vercel kills the function at 30s.
  // These only change timing/transport, never the data returned — so every
  // conference site keeps getting identical responses, just faster, and a
  // slow/unreachable ES now errors in ~5s instead of producing a 504.
  requestTimeout: 5000,   // give up on a single ES request after 5s
  pingTimeout: 3000,
  maxRetries: 1,          // default 3 retries × timeout can blow the budget
  compression: true,      // gzip large payloads — big transfer-time win
  sniffOnStart: false
});

// Hard wall-clock deadline on READ requests.
//
// In production a single cross-region `get`/`search` (e.g. the ~2.3MB
// cdbms_speakers_info doc) was observed to hang the full 30s and get killed by
// Vercel (504) DESPITE requestTimeout:5000 above — i.e. the client-level
// timeout did not abort the stalled request. This guarantees the handler
// settles within ES_HARD_DEADLINE_MS: it aborts the underlying request via
// AbortController AND rejects regardless, so the controller returns a fast
// error (the frontend's retry+fallback then renders) instead of riding to the
// platform kill. Reads only — writes (index/update) keep the config timeout so
// we never abort a partial write.
const HARD_DEADLINE_MS = Number(process.env.ES_HARD_DEADLINE_MS) || 8000;

function withHardDeadline(fn) {
  return function (params, options = {}) {
    // Respect an explicit caller-supplied signal/timeout — don't double-guard.
    if (options.signal || options.abortController) return fn(params, options);

    const controller = new AbortController();
    const op = fn(params, { ...options, signal: controller.signal });
    // Once the race is lost, `op` may still reject (RequestAbortedError) with no
    // handler attached — swallow that to avoid an unhandledRejection.
    op.catch(() => {});

    let timer;
    const guard = new Promise((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        const err = new Error(`Elasticsearch request exceeded hard deadline of ${HARD_DEADLINE_MS}ms`);
        err.name = 'ESHardDeadlineError';
        reject(err);
      }, HARD_DEADLINE_MS);
    });

    return Promise.race([op, guard]).finally(() => clearTimeout(timer));
  };
}

client.search = withHardDeadline(client.search.bind(client));
client.get = withHardDeadline(client.get.bind(client));

module.exports = client;
