import { relations } from 'drizzle-orm/relations';
import { tenants, featureFlags, features } from './schema';

export const featureFlagsRelations = relations(featureFlags, ({ one }) => ({
  tenant: one(tenants, {
    fields: [featureFlags.tenantId],
    references: [tenants.id],
  }),
  feature: one(features, {
    fields: [featureFlags.featureId],
    references: [features.id],
  }),
}));

export const tenantsRelations = relations(tenants, ({ many }) => ({
  featureFlags: many(featureFlags),
}));

export const featuresRelations = relations(features, ({ many }) => ({
  featureFlags: many(featureFlags),
}));
