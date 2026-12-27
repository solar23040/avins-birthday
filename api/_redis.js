/**
 * Shared Redis helper for Vercel Serverless Functions.
 * Supports:
 *  1) Standard Redis URL (REDIS_URL) via `redis` package
 *  2) Upstash / Vercel KV REST API (KV_REST_API_URL + KV_REST_API_TOKEN)
 *  3) Graceful in-memory fallback when no Redis env vars are configured yet
 */

const memoryStore = globalThis.__avenMemoryStore || new Map();
globalThis.__avenMemoryStore = memoryStore;

let redisClientPromise = null;

async function getRedisClient() {
  if (!process.env.REDIS_URL) return null;
  if (!redisClientPromise) {
    const { createClient } = require('redis');
    const client = createClient({ url: process.env.REDIS_URL });
    client.on('error', (err) => console.error('Redis Client Error:', err));
    redisClientPromise = client.connect().then(() => client).catch((err) => {
      console.error('Failed to connect to Redis:', err);
      redisClientPromise = null;
      return null;
    });
  }
  return redisClientPromise;
}

async function kvRestCommand(command) {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command)
  });

  if (!res.ok) {
    throw new Error(`KV REST error: ${res.status}`);
  }
  const data = await res.json();
  return data.result;
}

async function cacheGet(key) {
  const client = await getRedisClient();
  if (client) {
    const val = await client.get(key);
    return { value: val ? JSON.parse(val) : null, backend: 'redis' };
  }

  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    const val = await kvRestCommand(['GET', key]);
    return { value: val ? JSON.parse(val) : null, backend: 'redis' };
  }

  const entry = memoryStore.get(key);
  if (entry && (!entry.expiresAt || entry.expiresAt > Date.now())) {
    return { value: entry.value, backend: 'memory' };
  }
  return { value: null, backend: 'memory' };
}

async function cacheSet(key, value, ttlSeconds) {
  const serialized = JSON.stringify(value);
  const client = await getRedisClient();
  if (client) {
    if (ttlSeconds) {
      await client.setEx(key, ttlSeconds, serialized);
    } else {
      await client.set(key, serialized);
    }
    return 'redis';
  }

  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    if (ttlSeconds) {
      await kvRestCommand(['SET', key, serialized, 'EX', String(ttlSeconds)]);
    } else {
      await kvRestCommand(['SET', key, serialized]);
    }
    return 'redis';
  }

  memoryStore.set(key, {
    value,
    expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null
  });
  return 'memory';
}

async function cacheDel(key) {
  const client = await getRedisClient();
  if (client) {
    await client.del(key);
    return;
  }
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    await kvRestCommand(['DEL', key]);
    return;
  }
  memoryStore.delete(key);
}

module.exports = { cacheGet, cacheSet, cacheDel };
