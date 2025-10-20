import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import {
  tenants,
  featureFlags,
  features,
  values,
  valuesTenantsView,
} from '../../../drizzle/schema';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, and, desc, like } from 'drizzle-orm';
import { GetFeaturesQueryDto } from './dto/get-features.dto';
import { UpsertFeatureDto, StrategyDto } from './dto/upsert-feature.dto';
import { AuditService } from '../audit/audit.service';
import { CacheService } from '../redis/cache.service';
import type { EnvDto } from './dto/get-features.dto';
import { sql } from 'drizzle-orm';
@Injectable()
export class FeatureService {
  constructor(
    @Inject('DRIZZLE') private readonly db: ReturnType<typeof drizzle>,
    private readonly auditService: AuditService,
    private readonly cache: CacheService,
  ) {}

  async getTest() {
    throw new BadRequestException('Test error from FeatureService');
    const result = await this.db.execute(
      sql`SELECT * FROM values_tenants_view;`,
    );

    return result;
  }

  async getData() {
    const results = await this.db.select().from(valuesTenantsView);
  }

  async getFeatures(query: GetFeaturesQueryDto) {
    // const results = await this.db
    //   .select()
    //   .from(tenantValuesDetails)
    //   .where(eq(schema.tenantValuesDetails.tenantName, 'Super Corp'));

    // // results will be fully typed!
    // console.log(results);
    const test = await this.db.select().from(featureFlags);
    console.log(test);

    const dataPerPage = query.limit ?? 10;
    const currentPage = query.page ?? 1;
    const offset = (currentPage - 1) * dataPerPage;

    const targetTenant = await this.db
      .select()
      .from(tenants)
      .where(eq(tenants.id, 1))
      .fullJoin(values, eq(tenants.id, values.id));
    console.log(targetTenant);

    const tenantId = 5;

    const cacheKey = this.cache.buildKey([
      'features:list',
      query.tenant,
      query.env,
      query.enabled,
      query.feature,
      currentPage,
    ]);

    const cached = await this.cache.get<unknown>(cacheKey);
    if (cached) {
      return { success: true, data: cached };
    }

    const whereClauses = [
      eq(featureFlags.env, query.env),
      eq(featureFlags.tenantId, tenantId),
    ];

    if (typeof query.enabled === 'boolean') {
      whereClauses.push(eq(featureFlags.enabled, query.enabled));
    }

    let featureIds: Set<number> | null = null;
    if (query.feature) {
      const featureRows = await this.db
        .select()
        .from(features)
        .where(like(features.name, `%${query.feature}%`));
      featureIds = new Set(featureRows.map((f) => f.id));
    }

    const dataRaw = await this.db
      .select()
      .from(featureFlags)
      .where(and(...whereClauses))
      .orderBy(desc(featureFlags.createdAt))
      .limit(dataPerPage)
      .offset(offset);

    let data = dataRaw;
    if (featureIds) {
      data = dataRaw.filter((row) => featureIds.has(row.featureId));
    }

    await this.cache.set(cacheKey, data, 60);
    return { success: true, data };
  }

  async upsertFeatureFlag(actor: string, input: UpsertFeatureDto) {
    const { tenant, feature, env, strategy, enabled, rolloutPercentage } =
      input;

    const targetTenant = await this.db
      .select()
      .from(tenants)
      .where(eq(tenants.slug, tenant));
    if (targetTenant.length === 0) {
      throw new NotFoundException(`Tenant not found: ${tenant}`);
    }
    const tenantId = targetTenant[0].id;

    let [featureRow] = await this.db
      .select()
      .from(features)
      .where(eq(features.name, feature));
    if (!featureRow) {
      [featureRow] = await this.db
        .insert(features)
        .values({ name: feature })
        .returning();
    }

    const compute = () => {
      if (strategy === StrategyDto.BOOLEAN) {
        return {
          enabled: Boolean(enabled),
          rolloutPercentage: enabled ? 100 : 0,
        };
      }
      if (strategy === StrategyDto.PERCENTAGE_ROLLOUT) {
        const pct =
          typeof rolloutPercentage === 'number' ? rolloutPercentage : 0;
        return { enabled: pct > 0, rolloutPercentage: pct };
      }
      // USER_TARGETING or unknown strategies fall back to provided values
      return {
        enabled: Boolean(enabled),
        rolloutPercentage:
          typeof rolloutPercentage === 'number' ? rolloutPercentage : 0,
      };
    };

    const { enabled: nextEnabled, rolloutPercentage: nextRollout } = compute();

    const existing = await this.db
      .select()
      .from(featureFlags)
      .where(
        and(
          eq(featureFlags.tenantId, tenantId),
          eq(featureFlags.featureId, featureRow.id),
          eq(featureFlags.env, env),
        ),
      );

    if (existing.length > 0) {
      const before = existing[0];
      const [updated] = await this.db
        .update(featureFlags)
        .set({ enabled: nextEnabled, rolloutPercentage: nextRollout })
        .where(
          and(
            eq(featureFlags.tenantId, tenantId),
            eq(featureFlags.featureId, featureRow.id),
            eq(featureFlags.env, env),
          ),
        )
        .returning();

      await this.auditService.log({
        actor,
        action: 'update',
        entityType: 'feature_flag',
        entityId: updated.id,
        before,
        after: updated,
      });

      await this.cache.delByPrefix(
        this.cache.buildKey(['features:list', tenant]),
      );

      return { success: true, data: updated };
    }

    const [inserted] = await this.db
      .insert(featureFlags)
      .values({
        env,
        featureId: featureRow.id,
        tenantId,
        enabled: nextEnabled,
        rolloutPercentage: nextRollout,
      })
      .returning();

    await this.auditService.log({
      actor,
      action: 'create',
      entityType: 'feature_flag',
      entityId: inserted.id,
      after: inserted,
    });

    await this.cache.delByPrefix(
      this.cache.buildKey(['features:list', tenant]),
    );

    return { success: true, data: inserted };
  }

  async deleteFlag(
    actor: string,
    params: { tenant: string; env: EnvDto; feature: string },
  ) {
    const { tenant, env, feature } = params;

    const targetTenant = await this.db
      .select()
      .from(tenants)
      .where(eq(tenants.slug, tenant));
    if (targetTenant.length === 0) {
      throw new NotFoundException(`Tenant not found: ${tenant}`);
    }
    const tenantId = targetTenant[0].id;

    const [featureRow] = await this.db
      .select()
      .from(features)
      .where(eq(features.name, feature));
    if (!featureRow) {
      throw new NotFoundException(`Feature not found: ${feature}`);
    }

    const existing = await this.db
      .select()
      .from(featureFlags)
      .where(
        and(
          eq(featureFlags.tenantId, tenantId),
          eq(featureFlags.featureId, featureRow.id),
          eq(featureFlags.env, env),
        ),
      );
    if (existing.length === 0) {
      throw new NotFoundException('Feature flag not found');
    }
    const before = existing[0];

    const [deleted] = await this.db
      .delete(featureFlags)
      .where(
        and(
          eq(featureFlags.tenantId, tenantId),
          eq(featureFlags.featureId, featureRow.id),
          eq(featureFlags.env, env),
        ),
      )
      .returning();

    await this.auditService.log({
      actor,
      action: 'delete',
      entityType: 'feature_flag',
      entityId: deleted.id,
      before,
    });

    await this.cache.delByPrefix(
      this.cache.buildKey(['features:list', tenant]),
    );

    return { success: true };
  }
}
