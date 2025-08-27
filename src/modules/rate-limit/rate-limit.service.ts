import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { REDIS } from '../redis/redis.constants';
import type Redis from 'ioredis';

@Injectable()
export class RateLimitService {
  private readonly burst: number;
  private readonly sustained: number;
  private readonly windowSec: number;

  constructor(
    @Inject(REDIS) private readonly redis: Redis,
    private readonly config: ConfigService,
  ) {
    this.burst = Number(config.get('RATE_LIMIT_BURST') || 50);
    this.sustained = Number(config.get('RATE_LIMIT_SUSTAINED') || 200);
    this.windowSec = Number(config.get('RATE_LIMIT_WINDOW_SECONDS') || 60);
  }

  async take(tenantKey: string) {
    const now = Date.now();
    const windowKey = `ratelimit:${tenantKey}:${Math.floor(now / (this.windowSec * 1000))}`;
    const burstKey = `ratelimit:burst:${tenantKey}`;

    const pipeline = this.redis.multi();
    pipeline.incr(windowKey).expire(windowKey, this.windowSec, 'NX');
    pipeline.incr(burstKey).expire(burstKey, 10, 'NX');
    const [[, sustainedCount], [,], [, burstCount]] =
      (await pipeline.exec()) as [
        [unknown, number],
        [unknown, unknown],
        [unknown, number],
      ];

    const remainingSustained = Math.max(
      this.sustained - Number(sustainedCount),
      0,
    );
    const remainingBurst = Math.max(this.burst - Number(burstCount), 0);
    const allowed = remainingSustained > 0 && remainingBurst > 0;
    const retryAfter = allowed ? 0 : this.windowSec;
    const resetAt =
      Math.floor(now / 1000 / this.windowSec) * this.windowSec + this.windowSec;

    return {
      allowed,
      remaining: Math.min(remainingSustained, remainingBurst),
      retryAfter,
      limit: this.sustained,
      resetAt,
    };
  }
}
