import {
  pgTable,
  serial,
  integer,
  varchar, // Değişken uzunluklu metin (string) alanları için
  boolean, // true/false değerleri için
  timestamp, // Zaman damgası (tarih ve saat) için
  pgEnum,
  index,
  jsonb,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// This defines a table named 'values' in the 'public' schema.
export const values = pgTable('values', {
  // 'id' is a primary key that auto-increments.
  id: serial('id').primaryKey(),
  // 'number' is an integer column.
  number: integer('number'),
});

// 1. Ortam (Environment) Enum'ı
// `env` sütununda sadece bu değerlerin kullanılmasına izin vererek veri tutarlılığını sağlarız.
export const environmentEnum = pgEnum('environment', [
  'development',
  'staging',
  'production',
]);

export const roleEnum = pgEnum('role', ['admin', 'tenant']);

export type TEnvironment = (typeof environmentEnum.enumValues)[number];

export const tenants = pgTable('tenants', {
  id: serial('id').primaryKey(),

  name: varchar('name', { length: 256 }).notNull(),
  slug: varchar('slug', { length: 256 }).notNull(),
  role: roleEnum('role').default('tenant').notNull(),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const features = pgTable('features', {
  id: serial('id').primaryKey(),

  name: varchar('name', { length: 256 }).notNull().unique(),
});

export const featureFlags = pgTable('feature_flags', {
  id: serial('id').primaryKey(),

  tenantId: integer('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),

  featureId: integer('feature_id')
    .notNull()
    .references(() => features.id, { onDelete: 'cascade' }),

  env: environmentEnum('env').notNull(),

  enabled: boolean('enabled').default(false).notNull(),
  rolloutPercentage: integer('rollout_percentage').notNull().default(0), // 0–100

  createdAt: timestamp('created_at').defaultNow().notNull(),

  updatedAt: timestamp('updated_at')
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actor: varchar('actor', { length: 256 }).notNull(), // user id or api key
    action: varchar('action', { length: 64 }).notNull(), // create|update|delete|promote
    entityType: varchar('entity_type', { length: 64 }).notNull(), // feature_flag
    entityId: integer('entity_id').notNull(),
    before: jsonb('before'),
    after: jsonb('after'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      entityIdx: index('audit_logs_entity_idx').on(
        table.entityType,
        table.entityId,
        table.createdAt,
      ),
    };
  },
);

export const userTargetings = {
  id: serial('id').primaryKey(),
  featureFlagId: integer('feature_flag_id')
    .notNull()
    .references(() => featureFlags.id, { onDelete: 'cascade' }),
  userId: varchar('user_id', { length: 255 }).notNull(),
};

export const tenantsRelations = relations(tenants, ({ many }) => ({
  // Bir kiracının birden çok özellik bayrağı olabilir.
  featureFlags: many(featureFlags),
}));

export const featureFlagsRelations = relations(featureFlags, ({ one }) => ({
  // Bir özellik bayrağı sadece bir kiracıya aittir.
  tenant: one(tenants, {
    fields: [featureFlags.tenantId],
    references: [tenants.id],
  }),
}));
