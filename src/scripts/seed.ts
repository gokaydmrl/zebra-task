import { createDrizzle } from '../modules/database/db.service';
import { tenants, features, featureFlags } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';

async function main() {
  const db = createDrizzle();

  // Seed definitions: original plus 4 more
  const seeds: Array<{
    slug: string;
    name: string;
    featureName: string;
  }> = [
    { slug: 'zebra', name: 'Zebra Inc', featureName: 'beta-dashboard' },
    { slug: 'zebra-2', name: 'Zebra LLC 2', featureName: 'new-payments' },
    { slug: 'zebra-3', name: 'Zebra Co 3', featureName: 'alpha-chat' },
    { slug: 'zebra-4', name: 'Zebra Systems 4', featureName: 'dark-mode' },
    { slug: 'zebra-5', name: 'Zebra Labs 5', featureName: 'improved-search' },
  ];

  const envs: Array<'development' | 'staging' | 'production'> = [
    'development',
    'staging',
    'production',
  ];

  for (const seed of seeds) {
    const { slug, name, featureName } = seed;

    const existingTenant = await db
      .select()
      .from(tenants)
      .where(eq(tenants.slug, slug));
    let tenantId = existingTenant[0]?.id;
    if (!tenantId) {
      const inserted = await db
        .insert(tenants)
        .values({ slug, name })
        .returning();
      tenantId = inserted[0].id;
    }

    const existingFeature = await db
      .select()
      .from(features)
      .where(eq(features.name, featureName));
    let featureId = existingFeature[0]?.id;
    if (!featureId) {
      const inserted = await db
        .insert(features)
        .values({ name: featureName })
        .returning();
      featureId = inserted[0].id;
    }

    for (const env of envs) {
      await db
        .insert(featureFlags)
        .values({
          tenantId,
          featureId,
          env,
          enabled: env !== 'production',
          rolloutPercentage: env === 'production' ? 0 : 100,
        })
        .onConflictDoNothing?.();
    }
  }

  console.log('Seed completed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
