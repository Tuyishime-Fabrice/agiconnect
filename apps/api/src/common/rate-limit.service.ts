import { HttpException, HttpStatus, Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { config } from '../config';

/** Fixed-window rate limits per key. Redis when configured, memory otherwise (tests, single process). */
@Injectable()
export class RateLimitService implements OnModuleDestroy {
  private redis: Redis | null = null;
  private mem = new Map<string, { n: number; until: number }>();

  constructor() {
    const url = config().REDIS_URL;
    if (url) this.redis = new Redis(url, { maxRetriesPerRequest: 1, lazyConnect: false });
  }

  async onModuleDestroy() {
    await this.redis?.quit().catch(() => undefined);
  }

  async hit(key: string, limit: number, windowSec: number): Promise<boolean> {
    const k = `rl:${key}`;
    if (this.redis) {
      try {
        const n = await this.redis.incr(k);
        if (n === 1) await this.redis.expire(k, windowSec);
        return n <= limit;
      } catch {
        // fall through to memory if Redis is briefly unavailable
      }
    }
    const now = Date.now();
    const cur = this.mem.get(k);
    if (!cur || cur.until < now) {
      this.mem.set(k, { n: 1, until: now + windowSec * 1000 });
      return true;
    }
    cur.n += 1;
    return cur.n <= limit;
  }

  async enforce(key: string, limit: number, windowSec: number) {
    if (!(await this.hit(key, limit, windowSec))) {
      throw new HttpException({ title: 'Too many attempts. Please wait a little and try again.' }, HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  /** Clears every counter. Development and test tooling only; never exposed in production. */
  async reset() {
    this.mem.clear();
    if (!this.redis) return;
    try {
      let cursor = '0';
      do {
        const [next, keys] = await this.redis.scan(cursor, 'MATCH', 'rl:*', 'COUNT', 500);
        if (keys.length) await this.redis.del(...keys);
        cursor = next;
      } while (cursor !== '0');
    } catch {
      // nothing to clear if Redis is unavailable
    }
  }
}
