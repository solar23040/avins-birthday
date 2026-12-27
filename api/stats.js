const { cacheGet, cacheSet } = require('./_redis');

const STATS_KEY = 'aven:birthday:stats';
const DEFAULT_STATS = { hypeCount: 17, eggsFound: 0 };

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const stored = await cacheGet(STATS_KEY);
      const stats = stored.value || DEFAULT_STATS;
      return res.status(200).end(JSON.stringify({ ...stats, backend: stored.backend }));
    } catch (err) {
      console.error('GET /api/stats error:', err);
      return res.status(500).end(JSON.stringify({ error: 'Failed to load stats' }));
    }
  }

  if (req.method === 'POST') {
    try {
      const stored = await cacheGet(STATS_KEY);
      const current = stored.value || { ...DEFAULT_STATS };
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

      if (body.action === 'hype') {
        current.hypeCount = (Number(current.hypeCount) || 17) + 1;
      }

      const backend = await cacheSet(STATS_KEY, current);
      return res.status(200).end(JSON.stringify({ ...current, backend }));
    } catch (err) {
      console.error('POST /api/stats error:', err);
      return res.status(500).end(JSON.stringify({ error: 'Failed to update stats' }));
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).end(JSON.stringify({ error: 'Method not allowed' }));
};
