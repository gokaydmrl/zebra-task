import {
  Controller,
  Get,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { RateLimitInterceptor } from '../rate-limit/rate-limit.interceptor';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Inject } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { auditLogs, featureFlags, tenants } from '../../../drizzle/schema';
import { GetAuditQueryDto } from './dto/get-audit-query.dto';
type Db = ReturnType<typeof drizzle>;

@ApiTags('audit')
@ApiBearerAuth()
//@UseGuards(JwtAuthGuard)
@UseInterceptors(RateLimitInterceptor)
@Controller('audit-logs')
export class AuditController {
  constructor(@Inject('DRIZZLE') private readonly db: Db) {}

  @Get()
  async list(@Query() query: GetAuditQueryDto) {
    const { tenant, page = 1, limit = 20 } = query;

    if (tenant) {
      const rows = await this.db
        .select({
          id: auditLogs.id,
          actor: auditLogs.actor,
          action: auditLogs.action,
          entityType: auditLogs.entityType,
          entityId: auditLogs.entityId,
          before: auditLogs.before,
          after: auditLogs.after,
          createdAt: auditLogs.createdAt,
        })
        .from(auditLogs)
        .leftJoin(featureFlags, eq(auditLogs.entityId, featureFlags.id))
        .leftJoin(tenants, eq(featureFlags.tenantId, tenants.id))
        .where(eq(tenants.slug, tenant))
        .orderBy(desc(auditLogs.createdAt))
        .limit(limit)
        .offset((page - 1) * limit);
      return { data: rows };
    }

    const rows = await this.db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset((page - 1) * limit);
    return { data: rows };
  }
}
