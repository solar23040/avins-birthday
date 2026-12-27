const { cacheGet, cacheSet, cacheDel } = require('./_redis');

const GIFTS_KEY = 'aven:birthday:gifts';
const GIFTS_CACHE_KEY = 'aven:birthday:gifts:cache';
const CACHE_TTL_SECONDS = 60;

const DEFAULT_GIFTS = [
  {
    id: 'seed-1',
    item: 'Valorant Points (VP) Bundle',
    category: 'Valorant',
    note: 'For that next clean skin & guaranteed ACE energy.',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    source: 'preset'
  },
  {
    id: 'seed-2',
    item: 'Fortnite V-Bucks + Battle Pass',
    category: 'Fortnite',
    note: 'Next drop: Level 17 Victory Royale!',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    source: 'preset'
  }
];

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
      // Check Redis cache first
      const cached = await cacheGet(GIFTS_CACHE_KEY);
      if (cached.value) {
        return sendJson(
          res,
          200,
          { gifts: cached.value, cache: 'HIT', backend: cached.backend },
          'HIT'
        );
      }

      // Cache miss -> load persistent list and warm the cache
      const stored = await cacheGet(GIFTS_KEY);
      const gifts = Array.isArray(stored.value) && stored.value.length ? stored.value : DEFAULT_GIFTS;
      await cacheSet(GIFTS_CACHE_KEY, gifts, CACHE_TTL_SECONDS);

      return sendJson(
        res,
        200,
        { gifts, cache: 'MISS', backend: stored.backend },
        'MISS'
      );
    } catch (err) {
      console.error('GET /api/gifts error:', err);
      return sendJson(res, 500, { error: 'Failed to load gifts' }, 'ERROR');
    }
  }

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const item = String(body.item || '').trim().slice(0, 100);
      const category = String(body.category || 'Custom Wish').trim().slice(0, 40);
      const note = String(body.note || '').trim().slice(0, 240);

      if (!item) {
        return sendJson(res, 400, { error: 'Gift item is required.' });
      }

      const stored = await cacheGet(GIFTS_KEY);
      const currentGifts = Array.isArray(stored.value) && stored.value.length
        ? stored.value
        : [...DEFAULT_GIFTS];

      const newEntry = {
        id: 'gift-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        item,
        category,
        note,
        createdAt: new Date().toISOString(),
        source: 'user'
      };

      const updated = [newEntry, ...currentGifts].slice(0, 50);
      const backend = await cacheSet(GIFTS_KEY, updated);
      await cacheDel(GIFTS_CACHE_KEY);
      await cacheSet(GIFTS_CACHE_KEY, updated, CACHE_TTL_SECONDS);

      return sendJson(
        res,
        201,
        { gift: newEntry, gifts: updated, cache: 'UPDATED', backend },
        'BYPASS'
      );
    } catch (err) {
      console.error('POST /api/gifts error:', err);
      return sendJson(res, 500, { error: 'Failed to save gift wish' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, { error: 'Method not allowed' });
};
