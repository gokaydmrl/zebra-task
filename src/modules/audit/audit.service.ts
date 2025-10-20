import { Inject, Injectable } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { auditLogs } from '../../../drizzle/schema';

type Db = ReturnType<typeof drizzle>;

@Injectable()
export class AuditService {
  constructor(@Inject('DRIZZLE') private readonly db: Db) {}

  async log(params: {
    actor: string;
    action: string;
    entityType: string;
    entityId: number;
    before?: unknown;
    after?: unknown;
  }) {
    const { actor, action, entityType, entityId, before, after } = params;
    await this.db.insert(auditLogs).values({
      actor,
      action,
      entityType,
      entityId,
      before: before,
      after: after,
    });
  }
}
