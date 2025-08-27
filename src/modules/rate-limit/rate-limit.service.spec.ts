import { RateLimitService } from './rate-limit.service';
import { ConfigService } from '@nestjs/config';

describe('RateLimitService', () => {
  function createRedisMock(execResult: [unknown, unknown, unknown]): {
    multi: () => {
      incr: () => unknown;
      expire: () => unknown;
      exec: () => Promise<unknown>;
    };
  } {
    const pipeline = {
      incr: () => pipeline,
      expire: () => pipeline,
      exec: () => Promise.resolve(execResult),
    } as const;
    return {
      multi: () => pipeline,
    } as unknown as {
      multi: () => {
        incr: () => unknown;
        expire: () => unknown;
        exec: () => Promise<unknown>;
      };
    };
  }

  function createConfigMock(
    values: Record<string, unknown> = {},
  ): ConfigService {
    return {
      get: (k: string) => values[k] as string | number | undefined,
    } as unknown as ConfigService;
  }

  it('allows within limits and returns headers', async () => {
    const redis = createRedisMock([
      [null, 1],
      [null, null],
      [null, 1],
    ]);
    const service = new RateLimitService(
      redis,
      createConfigMock({
        RATE_LIMIT_BURST: 5,
        RATE_LIMIT_SUSTAINED: 10,
        RATE_LIMIT_WINDOW_SECONDS: 60,
      }),
    );

    const res = await service.take('tenant-a');
    expect(res.allowed).toBe(true);
    expect(res.remaining).toBeGreaterThan(0);
    expect(res.limit).toBe(10);
    expect(res.resetAt).toBeGreaterThan(0);
  });

  it('blocks when exceeding limits', async () => {
    const redis = createRedisMock([
      [null, 1000],
      [null, null],
      [null, 1000],
    ]);
    const service = new RateLimitService(redis, createConfigMock());
    const res = await service.take('tenant-b');
    expect(res.allowed).toBe(false);
    expect(res.retryAfter).toBeGreaterThan(0);
  });
});
