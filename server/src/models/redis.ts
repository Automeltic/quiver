import Redis from 'ioredis';
import { config } from '../config';

export const redis = new Redis(config.redis.url, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    if (times > 3) return null;
    return Math.min(times * 200, 2000);
  },
});

redis.on('error', (err) => {
  console.error('Redis error:', err.message);
});

export async function setSession(token: string, user: any, ttl: number = 7 * 24 * 60 * 60) {
  await redis.set(`sess:${token}`, JSON.stringify(user), 'EX', ttl);
}

export async function getSession(token: string): Promise<any | null> {
  const data = await redis.get(`sess:${token}`);
  return data ? JSON.parse(data) : null;
}

export async function delSession(token: string) {
  await redis.del(`sess:${token}`);
}

export async function setPresence(snippetId: string, userId: string) {
  await redis.sadd(`presence:${snippetId}`, userId);
  await redis.expire(`presence:${snippetId}`, 30);
}

export async function getPresence(snippetId: string): Promise<string[]> {
  return redis.smembers(`presence:${snippetId}`);
}

export async function removePresence(snippetId: string, userId: string) {
  await redis.srem(`presence:${snippetId}`, userId);
}

export async function checkRateLimit(key: string, maxRequests: number, windowMs: number): Promise<boolean> {
  const current = await redis.incr(`ratelimit:${key}`);
  if (current === 1) {
    await redis.pexpire(`ratelimit:${key}`, windowMs);
  }
  return current <= maxRequests;
}
