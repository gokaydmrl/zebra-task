import {
  pgTable,
  index,
  serial,
  varchar,
  integer,
  jsonb,
  timestamp,
  foreignKey,
  boolean,
  unique,
  pgView,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const environment = pgEnum('environment', [
  'development',
  'staging',
  'production',
]);
export const role = pgEnum('role', ['admin', 'tenant', 'user']);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial().primaryKey().notNull(),
    actor: varchar({ length: 256 }).notNull(),
    action: varchar({ length: 64 }).notNull(),
    entityType: varchar('entity_type', { length: 64 }).notNull(),
    entityId: integer('entity_id').notNull(),
    before: jsonb(),
    after: jsonb(),
    createdAt: timestamp('created_at', { mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('audit_logs_entity_idx').using(
      'btree',
      table.entityType.asc().nullsLast(),
      table.entityId.asc().nullsLast(),
      table.createdAt.asc().nullsLast(),
    ),
  ],
);

export const tenants = pgTable('tenants', {
  id: serial().primaryKey().notNull(),
  name: varchar({ length: 256 }).notNull(),
  slug: varchar({ length: 256 }).notNull(),
  role: role().default('tenant').notNull(),
  createdAt: timestamp('created_at', { mode: 'string' }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { mode: 'string' }).defaultNow().notNull(),
});

export const featureFlags = pgTable(
  'feature_flags',
  {
    id: serial().primaryKey().notNull(),
    tenantId: integer('tenant_id').notNull(),
    featureId: integer('feature_id').notNull(),
    env: environment().notNull(),
    enabled: boolean().default(false).notNull(),
    rolloutPercentage: integer('rollout_percentage').default(0).notNull(),
    createdAt: timestamp('created_at', { mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.tenantId],
      foreignColumns: [tenants.id],
      name: 'feature_flags_tenant_id_tenants_id_fk',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.featureId],
      foreignColumns: [features.id],
      name: 'feature_flags_feature_id_features_id_fk',
    }).onDelete('cascade'),
  ],
);

export const features = pgTable(
  'features',
  {
    id: serial().primaryKey().notNull(),
    name: varchar({ length: 256 }).notNull(),
  },
  (table) => [unique('features_name_unique').on(table.name)],
);

export const values = pgTable('values', {
  id: serial().primaryKey().notNull(),
  number: integer(),
  name: varchar({ length: 256 }),
  test: boolean().default(false).notNull(),
});
export const valuesTenantsView = pgView('values_tenants_view', {
  valueId: integer('value_id'),
  number: integer(),
  valueName: varchar('value_name', { length: 256 }),
  tenantId: integer('tenant_id'),
  tenantName: varchar('tenant_name', { length: 256 }),
  tenantSlug: varchar('tenant_slug', { length: 256 }),
  tenantRole: role('tenant_role'),
}).as(
  sql`SELECT v.id AS value_id, v.number, v.name AS value_name, t.id AS tenant_id, t.name AS tenant_name, t.slug AS tenant_slug, t.role AS tenant_role FROM "values" v, tenants t`,
);
