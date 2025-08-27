import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type Redis from 'ioredis';
import { REDIS } from './redis.constants';

@Injectable()
export class CacheService {
  constructor(
    @Inject(REDIS) private readonly redis: Redis,
    private readonly config: ConfigService,
  ) {}

  private getDefaultTtlSec(): number {
    const fromEnv = Number(this.config.get('CACHE_TTL_SECONDS'));
    return Number.isFinite(fromEnv) && fromEnv > 0 ? fromEnv : 60;
  }

  async get<T>(key: string): Promise<T | null> {
    const raw = await this.redis.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSec?: number): Promise<void> {
    const payload = JSON.stringify(value);
    const ttl = ttlSec ?? this.getDefaultTtlSec();
    await this.redis.set(key, payload, 'EX', ttl);
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async delByPrefix(prefix: string): Promise<number> {
    const keys = await this.redis.keys(`${prefix}*`);
    if (keys.length === 0) return 0;
    const deleted = await this.redis.del(...keys);
    return Number(deleted);
  }

  buildKey(parts: Array<string | number | boolean | undefined | null>): string {
    const normalized = parts
      .map((p) => (p === undefined || p === null ? '' : String(p)))
      .map((s) => s.replace(/[:\s]/g, '_'));
    return normalized.join(':');
  }
}
