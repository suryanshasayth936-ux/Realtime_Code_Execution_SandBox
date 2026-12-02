import Redis from "ioredis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAfterMs: number;
  backend: "redis" | "memory";
}

/**
 * Sliding-window rate limiter (default: 10 runs per 60s per room).
 * Uses Redis sorted sets when REDIS_URL is reachable, with automatic
 * in-memory sliding-window fallback for zero-dependency local dev.
 */
export class SlidingWindowRateLimiter {
  private redis: Redis | null = null;
  private redisAvailable = false;
  private memoryBuckets = new Map<string, number[]>();

  constructor(
    private readonly maxRequests = 10,
    private readonly windowMs = 60_000,
    redisUrl = process.env.REDIS_URL
  ) {
    if (redisUrl) {
      const client = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        retryStrategy: () => null,
      });
      client.on("ready", () => {
        this.redisAvailable = true;
      });
      client.on("error", () => {
        this.redisAvailable = false;
      });
      client.connect().catch(() => {
        this.redisAvailable = false;
      });
      this.redis = client;
    }
  }

  async consume(key: string): Promise<RateLimitResult> {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    if (this.redis && this.redisAvailable) {
      try {
        const redisKey = `ratelimit:exec:${key}`;
        const member = `${now}-${Math.random().toString(36).slice(2, 8)}`;
        const tx = this.redis.multi();
        tx.zremrangebyscore(redisKey, 0, windowStart);
        tx.zcard(redisKey);
        tx.zadd(redisKey, now, member);
        tx.pexpire(redisKey, this.windowMs);
        const replies = await tx.exec();
        const countBefore = Number(replies?.[1]?.[1] ?? 0);

        if (countBefore >= this.maxRequests) {
          await this.redis.zrem(redisKey, member);
          return {
            allowed: false,
            remaining: 0,
            resetAfterMs: this.windowMs,
            backend: "redis",
          };
        }

        return {
          allowed: true,
          remaining: Math.max(0, this.maxRequests - countBefore - 1),
          resetAfterMs: this.windowMs,
          backend: "redis",
        };
      } catch {
        this.redisAvailable = false;
      }
    }

    // In-memory sliding window fallback
    const timestamps = (this.memoryBuckets.get(key) ?? []).filter(
      (ts) => ts > windowStart
    );
    if (timestamps.length >= this.maxRequests) {
      this.memoryBuckets.set(key, timestamps);
      const oldest = timestamps[0] ?? now;
      return {
        allowed: false,
        remaining: 0,
        resetAfterMs: Math.max(1000, oldest + this.windowMs - now),
        backend: "memory",
      };
    }

    timestamps.push(now);
    this.memoryBuckets.set(key, timestamps);
    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - timestamps.length),
      resetAfterMs: this.windowMs,
      backend: "memory",
    };
  }
}
