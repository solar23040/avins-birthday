const { cacheGet, cacheSet, cacheDel } = require('./_redis');

const POLL_KEY = 'avin:birthday:poll';
const POLL_CACHE_KEY = 'avin:birthday:poll:cache';
const CACHE_TTL_SECONDS = 60;

const VALID_OPTIONS = ['miya_kebab', 'facing_east'];
const DEFAULT_VOTES = {
  miya_kebab: 0,
  facing_east: 0
};

function normalizeVotes(raw) {
  return {
    miya_kebab: Math.max(0, Number(raw && raw.miya_kebab) || 0),
    facing_east: Math.max(0, Number(raw && raw.facing_east) || 0)
  };
}

function sendJson(res, status, data, cacheHeader) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  if (cacheHeader) {
    res.setHeader('X-Cache', cacheHeader);
  }
  res.status(status).end(JSON.stringify(data));
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      const cached = await cacheGet(POLL_CACHE_KEY);
      if (cached.value) {
        const votes = normalizeVotes(cached.value);
        const total = votes.miya_kebab + votes.facing_east;
        return sendJson(res, 200, { votes, total, cache: 'HIT', backend: cached.backend }, 'HIT');
      }

      const stored = await cacheGet(POLL_KEY);
      const votes = normalizeVotes(stored.value || DEFAULT_VOTES);
      const total = votes.miya_kebab + votes.facing_east;
      await cacheSet(POLL_CACHE_KEY, votes, CACHE_TTL_SECONDS);

      return sendJson(res, 200, { votes, total, cache: 'MISS', backend: stored.backend }, 'MISS');
    } catch (err) {
      console.error('GET /api/poll error:', err);
      return sendJson(res, 500, { error: 'Failed to load restaurant poll' }, 'ERROR');
    }
  }

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const option = String(body.option || '').trim();

      if (!VALID_OPTIONS.includes(option)) {
        return sendJson(res, 400, { error: 'Invalid restaurant option.' });
      }

      const stored = await cacheGet(POLL_KEY);
      const votes = normalizeVotes(stored.value || DEFAULT_VOTES);
      votes[option] += 1;

      const total = votes.miya_kebab + votes.facing_east;
      const backend = await cacheSet(POLL_KEY, votes);
      await cacheDel(POLL_CACHE_KEY);
      await cacheSet(POLL_CACHE_KEY, votes, CACHE_TTL_SECONDS);

      return sendJson(res, 200, { votes, total, votedFor: option, cache: 'UPDATED', backend }, 'BYPASS');
    } catch (err) {
      console.error('POST /api/poll error:', err);
      return sendJson(res, 500, { error: 'Failed to record vote' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, { error: 'Method not allowed' });
};
