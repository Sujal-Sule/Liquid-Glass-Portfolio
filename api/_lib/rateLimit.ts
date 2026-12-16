import { createHash } from 'node:crypto';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const BURST_WINDOW_MS = 10 * 60_000;
const BURST_MAX_REQUESTS = 8;
const DAILY_WINDOW_MS = 24 * 60 * 60_000;
const DAILY_MAX_REQUESTS = 25;

export interface RateLimitResult {
  allowed: boolean;
  hashedIp: string;
  reason?: 'burst' | 'daily';
  retryAfterSec?: number;
}

const memoryBuckets = new Map<string, number[]>();

let upstashLimiters: { burst: Ratelimit; daily: Ratelimit } | null | undefined;

function getUpstashLimiters(): { burst: Ratelimit; daily: Ratelimit } | null {
  if (upstashLimiters !== undefined) return upstashLimiters;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    upstashLimiters = null;
    return null;
  }

  try {
    const redis = new Redis({ url, token });
    upstashLimiters = {
      burst: new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(BURST_MAX_REQUESTS, '10 m'),
        prefix: 'sujal:agent:burst',
      }),
      daily: new Ratelimit({
        redis,
        limiter: Ratelimit.fixedWindow(DAILY_MAX_REQUESTS, '24 h'),
        prefix: 'sujal:agent:daily',
      }),
    };
  } catch (err) {
    console.error('[rateLimit] Upstash init failed, falling back to memory:', err);
    upstashLimiters = null;
  }

  return upstashLimiters;
}

export function hashClientIp(rawIp: string): string {
  const normalized = (rawIp || 'unknown').split(',')[0].trim() || 'unknown';
  const salt = process.env.RATE_LIMIT_SALT?.trim() || 'sujal-portfolio-rate-limit-v1';
  return createHash('sha256').update(`${salt}:${normalized}`).digest('hex').slice(0, 32);
}

function checkInMemoryLimit(hashedIp: string): RateLimitResult {
  const now = Date.now();
  const dailyCutoff = now - DAILY_WINDOW_MS;
  const burstCutoff = now - BURST_WINDOW_MS;

  if (memoryBuckets.size > 2000) {
    for (const [key, stamps] of memoryBuckets.entries()) {
      if (stamps.every((ts) => ts < dailyCutoff)) {
        memoryBuckets.delete(key);
      }
    }
  }

  const dailyStamps = (memoryBuckets.get(hashedIp) ?? []).filter((ts) => ts > dailyCutoff);
  const burstStamps = dailyStamps.filter((ts) => ts > burstCutoff);

  if (burstStamps.length >= BURST_MAX_REQUESTS) {
    memoryBuckets.set(hashedIp, dailyStamps);
    const oldestBurst = burstStamps[0] ?? now;
    return {
      allowed: false,
      hashedIp,
      reason: 'burst',
      retryAfterSec: Math.max(1, Math.ceil((oldestBurst + BURST_WINDOW_MS - now) / 1000)),
    };
  }

  if (dailyStamps.length >= DAILY_MAX_REQUESTS) {
    memoryBuckets.set(hashedIp, dailyStamps);
    const oldestDaily = dailyStamps[0] ?? now;
    return {
      allowed: false,
      hashedIp,
      reason: 'daily',
      retryAfterSec: Math.max(1, Math.ceil((oldestDaily + DAILY_WINDOW_MS - now) / 1000)),
    };
  }

  dailyStamps.push(now);
  memoryBuckets.set(hashedIp, dailyStamps);
  return { allowed: true, hashedIp };
}

export async function checkAgentRateLimit(rawIp: string): Promise<RateLimitResult> {
  const hashedIp = hashClientIp(rawIp);
  const limiters = getUpstashLimiters();

  if (!limiters) {
    return checkInMemoryLimit(hashedIp);
  }

  try {
    const [burstRes, dailyRes] = await Promise.all([
      limiters.burst.limit(hashedIp),
      limiters.daily.limit(hashedIp),
    ]);

    if (!burstRes.success) {
      return {
        allowed: false,
        hashedIp,
        reason: 'burst',
        retryAfterSec: Math.max(1, Math.ceil((burstRes.reset - Date.now()) / 1000)),
      };
    }

    if (!dailyRes.success) {
      return {
        allowed: false,
        hashedIp,
        reason: 'daily',
        retryAfterSec: Math.max(1, Math.ceil((dailyRes.reset - Date.now()) / 1000)),
      };
    }

    return { allowed: true, hashedIp };
  } catch (err) {
    console.error('[rateLimit] Upstash check failed, using memory fallback:', err);
    return checkInMemoryLimit(hashedIp);
  }
}
