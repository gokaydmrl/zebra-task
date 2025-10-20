ALTER TYPE "public"."role" ADD VALUE 'user';--> statement-breakpoint
DROP INDEX "audit_logs_entity_idx";--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity_type" ,"entity_id" ,"created_at" );--> statement-breakpoint
CREATE OR REPLACE VIEW "public"."values_tenants_view" AS (SELECT v.id AS value_id, v.number, v.name AS value_name, t.id AS tenant_id, t.name AS tenant_name, t.slug AS tenant_slug, t.role AS tenant_role FROM "values" v, tenants t);