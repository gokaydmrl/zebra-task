import { Test } from '@nestjs/testing';
import { FeatureService } from './features.service';
import { AuditService } from '../audit/audit.service';
import { CacheService } from '../redis/cache.service';

describe('FeatureService', () => {
  let service: FeatureService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        FeatureService,
        { provide: 'DRIZZLE', useValue: { select: jest.fn() } },
        { provide: AuditService, useValue: { log: jest.fn() } },
        {
          provide: CacheService,
          useValue: {
            buildKey: jest.fn((parts: string[]) => parts.join(':')),
            get: jest.fn(),
            set: jest.fn(),
            delByPrefix: jest.fn(),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(FeatureService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
