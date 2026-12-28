import { runRawSql } from "./index";

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS "user" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE,
  "email_verified" boolean NOT NULL DEFAULT false,
  "image" text,
  "role" text NOT NULL DEFAULT 'user',
  "lgpd_accepted_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "session" (
  "id" text PRIMARY KEY NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "token" text NOT NULL UNIQUE,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "ip_address" text,
  "user_agent" text,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  "id" text PRIMARY KEY NOT NULL,
  "account_id" text NOT NULL,
  "provider_id" text NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "access_token" text,
  "refresh_token" text,
  "id_token" text,
  "access_token_expires_at" timestamptz,
  "refresh_token_expires_at" timestamptz,
  "scope" text,
  "password" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id" text PRIMARY KEY NOT NULL,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "plans" (
  "id" text PRIMARY KEY NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "price_monthly_cents" integer NOT NULL DEFAULT 0,
  "price_yearly_cents" integer NOT NULL DEFAULT 0,
  "max_customers" integer,
  "max_staff" integer,
  "max_campaigns" integer,
  "allow_custom_branding" boolean NOT NULL DEFAULT true,
  "allow_advanced_reports" boolean NOT NULL DEFAULT false,
  "allow_csv_export" boolean NOT NULL DEFAULT false,
  "trial_days" integer NOT NULL DEFAULT 14,
  "active" boolean NOT NULL DEFAULT true,
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "tenants" (
  "id" text PRIMARY KEY NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "segment" text NOT NULL DEFAULT 'oficina',
  "description" text,
  "phone" text,
  "address" text,
  "logo_url" text,
  "primary_color" text NOT NULL DEFAULT '#14161A',
  "accent_color" text NOT NULL DEFAULT '#14B8A6',
  "timezone" text NOT NULL DEFAULT 'America/Fortaleza',
  "status" text NOT NULL DEFAULT 'active',
  "suspended_reason" text,
  "plan_id" text NOT NULL REFERENCES "plans"("id"),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "tenants_status_idx" ON "tenants" ("status");

CREATE TABLE IF NOT EXISTS "memberships" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "role" text NOT NULL DEFAULT 'staff',
  "active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "memberships_tenant_user_uniq" ON "memberships" ("tenant_id", "user_id");
CREATE INDEX IF NOT EXISTS "memberships_user_idx" ON "memberships" ("user_id");

CREATE TABLE IF NOT EXISTS "invitations" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "email" text NOT NULL,
  "role" text NOT NULL DEFAULT 'staff',
  "token" text NOT NULL UNIQUE,
  "invited_by_user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "status" text NOT NULL DEFAULT 'pending',
  "expires_at" timestamptz NOT NULL,
  "accepted_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "invitations_tenant_idx" ON "invitations" ("tenant_id");

CREATE TABLE IF NOT EXISTS "customers" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "public_code" text NOT NULL UNIQUE,
  "display_name" text NOT NULL,
  "email" text NOT NULL,
  "phone" text,
  "marketing_consent" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "customers_tenant_user_uniq" ON "customers" ("tenant_id", "user_id");
CREATE INDEX IF NOT EXISTS "customers_tenant_idx" ON "customers" ("tenant_id");
CREATE INDEX IF NOT EXISTS "customers_user_idx" ON "customers" ("user_id");

CREATE TABLE IF NOT EXISTS "campaigns" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "description" text,
  "reward_title" text NOT NULL,
  "reward_description" text,
  "stamps_required" integer NOT NULL DEFAULT 10,
  "card_color" text NOT NULL DEFAULT '#14161A',
  "stamp_color" text NOT NULL DEFAULT '#14B8A6',
  "stamp_icon" text NOT NULL DEFAULT 'wrench',
  "rules_text" text,
  "eligibility_criteria" text,
  "max_stamps_per_day" integer NOT NULL DEFAULT 3,
  "allow_multiple_cycles" boolean NOT NULL DEFAULT true,
  "valid_until" timestamptz,
  "join_code" text NOT NULL UNIQUE,
  "active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "campaigns_tenant_idx" ON "campaigns" ("tenant_id");

CREATE TABLE IF NOT EXISTS "loyalty_cards" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "campaign_id" text NOT NULL REFERENCES "campaigns"("id") ON DELETE CASCADE,
  "customer_id" text NOT NULL REFERENCES "customers"("id") ON DELETE CASCADE,
  "cycle_number" integer NOT NULL DEFAULT 1,
  "stamps_count" integer NOT NULL DEFAULT 0,
  "status" text NOT NULL DEFAULT 'active',
  "completed_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "loyalty_cards_campaign_customer_cycle_uniq"
  ON "loyalty_cards" ("campaign_id", "customer_id", "cycle_number");
CREATE INDEX IF NOT EXISTS "loyalty_cards_tenant_idx" ON "loyalty_cards" ("tenant_id");
CREATE INDEX IF NOT EXISTS "loyalty_cards_customer_idx" ON "loyalty_cards" ("customer_id");

CREATE TABLE IF NOT EXISTS "stamps" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "campaign_id" text NOT NULL REFERENCES "campaigns"("id") ON DELETE CASCADE,
  "card_id" text NOT NULL REFERENCES "loyalty_cards"("id") ON DELETE CASCADE,
  "customer_id" text NOT NULL REFERENCES "customers"("id") ON DELETE CASCADE,
  "issued_by_user_id" text NOT NULL REFERENCES "user"("id"),
  "idempotency_key" text NOT NULL UNIQUE,
  "note" text,
  "source" text NOT NULL DEFAULT 'manual',
  "reversed_at" timestamptz,
  "reversed_by_user_id" text REFERENCES "user"("id"),
  "reversal_reason" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "stamps_tenant_created_idx" ON "stamps" ("tenant_id", "created_at");
CREATE INDEX IF NOT EXISTS "stamps_card_idx" ON "stamps" ("card_id");
CREATE INDEX IF NOT EXISTS "stamps_customer_idx" ON "stamps" ("customer_id");

CREATE TABLE IF NOT EXISTS "rewards" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "campaign_id" text NOT NULL REFERENCES "campaigns"("id") ON DELETE CASCADE,
  "card_id" text NOT NULL REFERENCES "loyalty_cards"("id") ON DELETE CASCADE,
  "customer_id" text NOT NULL REFERENCES "customers"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "redeem_code" text NOT NULL UNIQUE,
  "status" text NOT NULL DEFAULT 'available',
  "unlocked_at" timestamptz NOT NULL DEFAULT now(),
  "redeemed_at" timestamptz,
  "redeemed_by_user_id" text REFERENCES "user"("id"),
  "idempotency_key" text UNIQUE,
  "note" text
);
ALTER TABLE "rewards" ADD COLUMN IF NOT EXISTS "tier_threshold" integer;
UPDATE "rewards" SET "tier_threshold" = substring("note" from '^Nível intermediário: ([0-9]{1,2}) selos$')::integer
WHERE "tier_threshold" IS NULL AND "status" = 'available' AND "note" LIKE 'Nível intermediário:%';
CREATE INDEX IF NOT EXISTS "rewards_tenant_status_idx" ON "rewards" ("tenant_id", "status");
CREATE INDEX IF NOT EXISTS "rewards_customer_idx" ON "rewards" ("customer_id");

CREATE TABLE IF NOT EXISTS "ephemeral_tokens" (
  "jti" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL,
  "kind" text NOT NULL,
  "subject_id" text NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "used_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "ephemeral_tokens_exp_idx" ON "ephemeral_tokens" ("expires_at");

CREATE TABLE IF NOT EXISTS "subscriptions" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL UNIQUE REFERENCES "tenants"("id") ON DELETE CASCADE,
  "plan_id" text NOT NULL REFERENCES "plans"("id"),
  "billing_cycle" text NOT NULL DEFAULT 'monthly',
  "status" text NOT NULL DEFAULT 'trialing',
  "provider" text NOT NULL DEFAULT 'sandbox_simulated',
  "external_id" text,
  "current_period_start" timestamptz NOT NULL DEFAULT now(),
  "current_period_end" timestamptz,
  "cancel_at_period_end" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "subscriptions_status_idx" ON "subscriptions" ("status");

CREATE TABLE IF NOT EXISTS "payments" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "subscription_id" text REFERENCES "subscriptions"("id") ON DELETE SET NULL,
  "amount_cents" integer NOT NULL,
  "currency" text NOT NULL DEFAULT 'BRL',
  "status" text NOT NULL,
  "provider" text NOT NULL DEFAULT 'sandbox_simulated',
  "external_id" text,
  "description" text,
  "paid_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "payments_tenant_idx" ON "payments" ("tenant_id");

CREATE TABLE IF NOT EXISTS "webhook_events" (
  "id" text PRIMARY KEY NOT NULL,
  "provider" text NOT NULL,
  "event_id" text NOT NULL UNIQUE,
  "event_type" text NOT NULL,
  "payload" jsonb NOT NULL,
  "processed_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text,
  "actor_user_id" text,
  "action" text NOT NULL,
  "entity_type" text NOT NULL,
  "entity_id" text,
  "metadata" jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "audit_logs_tenant_created_idx" ON "audit_logs" ("tenant_id", "created_at");
CREATE INDEX IF NOT EXISTS "audit_logs_action_idx" ON "audit_logs" ("action");

CREATE TABLE IF NOT EXISTS "local_outbox_emails" (
  "id" text PRIMARY KEY NOT NULL,
  "to_email" text NOT NULL,
  "subject" text NOT NULL,
  "text_body" text NOT NULL,
  "html_body" text,
  "status" text NOT NULL DEFAULT 'queued_local',
  "created_at" timestamptz NOT NULL DEFAULT now()
);

-- V1.2.3 feature flags em tenants existentes (idempotente)
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "enable_points" boolean NOT NULL DEFAULT false;
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "enable_cashback" boolean NOT NULL DEFAULT false;
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "points_per_real" integer NOT NULL DEFAULT 1;
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "cashback_percent_bps" integer NOT NULL DEFAULT 0;
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "credit_validity_days" integer NOT NULL DEFAULT 90;

CREATE TABLE IF NOT EXISTS "push_subscriptions" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "tenant_id" text REFERENCES "tenants"("id") ON DELETE CASCADE,
  "endpoint" text NOT NULL UNIQUE,
  "p256dh" text NOT NULL,
  "auth" text NOT NULL,
  "active" boolean NOT NULL DEFAULT true,
  "birthday_consent" boolean NOT NULL DEFAULT false,
  "birthday_month_day" text,
  "consent_granted_at" timestamptz NOT NULL DEFAULT now(),
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "push_subscriptions_user_idx" ON "push_subscriptions" ("user_id");

CREATE TABLE IF NOT EXISTS "push_notifications_log" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "tenant_id" text REFERENCES "tenants"("id") ON DELETE CASCADE,
  "category" text NOT NULL,
  "dedup_key" text NOT NULL UNIQUE,
  "title" text NOT NULL,
  "body" text NOT NULL,
  "status" text NOT NULL DEFAULT 'queued_local',
  "scheduled_for" timestamptz,
  "sent_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "push_notifications_log_user_idx" ON "push_notifications_log" ("user_id", "created_at");

CREATE TABLE IF NOT EXISTS "campaign_rewards" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "campaign_id" text NOT NULL REFERENCES "campaigns"("id") ON DELETE CASCADE,
  "stamps_threshold" integer NOT NULL,
  "title" text NOT NULL,
  "description" text,
  "active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "campaign_rewards_campaign_threshold_uniq"
  ON "campaign_rewards" ("campaign_id", "stamps_threshold");
CREATE INDEX IF NOT EXISTS "campaign_rewards_tenant_idx" ON "campaign_rewards" ("tenant_id");

CREATE TABLE IF NOT EXISTS "wallet_accounts" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "customer_id" text NOT NULL REFERENCES "customers"("id") ON DELETE CASCADE,
  "points_balance" integer NOT NULL DEFAULT 0,
  "cashback_balance_cents" integer NOT NULL DEFAULT 0,
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "wallet_accounts_tenant_customer_uniq"
  ON "wallet_accounts" ("tenant_id", "customer_id");

CREATE TABLE IF NOT EXISTS "wallet_ledger" (
  "id" text PRIMARY KEY NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "customer_id" text NOT NULL REFERENCES "customers"("id") ON DELETE CASCADE,
  "account_id" text NOT NULL REFERENCES "wallet_accounts"("id") ON DELETE CASCADE,
  "kind" text NOT NULL,
  "amount" integer NOT NULL,
  "purchase_amount_cents" integer,
  "idempotency_key" text NOT NULL UNIQUE,
  "note" text,
  "expires_at" timestamptz,
  "actor_user_id" text REFERENCES "user"("id"),
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "wallet_ledger_tenant_customer_idx" ON "wallet_ledger" ("tenant_id", "customer_id");
CREATE INDEX IF NOT EXISTS "wallet_ledger_created_idx" ON "wallet_ledger" ("created_at");
`;

export async function migrateSchema(): Promise<void> {
  await runRawSql(SCHEMA_SQL);
}
