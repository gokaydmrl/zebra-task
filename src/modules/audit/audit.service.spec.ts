import { Test } from '@nestjs/testing';
import { AuditService } from './audit.service';
import { drizzle } from 'drizzle-orm/node-postgres';

describe('AuditService', () => {
  it('should be defined', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuditService,
        {
          provide: 'DRIZZLE',
          useValue: {
            insert: jest.fn(() => ({
              values: jest.fn().mockReturnThis(),
              returning: jest.fn(),
            })),
          },
        },
      ],
    }).compile();

    const svc = moduleRef.get(AuditService);
    expect(svc).toBeDefined();
  });
});

type Db = ReturnType<typeof drizzle>;

describe('AuditService', () => {
  it('logs audit entries via db.insert', async () => {
    const calls: Array<Record<string, unknown>> = [];
    const dbMock = {
      insert: () => ({
        values: (v: unknown) => {
          calls.push(v as Record<string, unknown>);
          return { returning: () => Promise.resolve([{}]) };
        },
      }),
    } as const;
    const svc = new AuditService(dbMock as unknown as Db);
    await svc.log({
      actor: 'a',
      action: 'create',
      entityType: 'feature_flag',
      entityId: 1,
      after: { x: 1 },
    });
    expect(calls.length).toBe(1);
    expect(calls[0].actor).toBe('a');
  });
});
