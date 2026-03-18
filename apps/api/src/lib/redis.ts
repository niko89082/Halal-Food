import { Redis } from 'ioredis';

let redis: Redis | null = null;

export function getRedis(): Redis | null {
  if (redis) return redis;

  const url = process.env.REDIS_URL;
  if (!url) {
    console.warn('[warden] REDIS_URL not set — queues and caching will be unavailable');
    return null;
  }

  redis = new Redis(url, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });

  redis.on('error', (err: Error) => {
    console.error('[warden] Redis connection error:', err.message);
  });

  return redis;
}

export { redis };
