import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const plans = pgTable("plans", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  priceMonthlyCents: integer("price_monthly_cents").notNull().default(0),
  priceYearlyCents: integer("price_yearly_cents").notNull().default(0),
  maxCustomers: integer("max_customers"), // null = ilimitado
  maxStaff: integer("max_staff"),
  maxCampaigns: integer("max_campaigns"),
  allowCustomBranding: boolean("allow_custom_branding").notNull().default(true),
  allowAdvancedReports: boolean("allow_advanced_reports").notNull().default(false),
  allowCsvExport: boolean("allow_csv_export").notNull().default(false),
  trialDays: integer("trial_days").notNull().default(14),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tenants = pgTable(
  "tenants",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    segment: text("segment").notNull().default("oficina"),
    description: text("description"),
    phone: text("phone"),
    address: text("address"),
    logoUrl: text("logo_url"),
    primaryColor: text("primary_color").notNull().default("#14161A"),
    accentColor: text("accent_color").notNull().default("#14B8A6"),
    timezone: text("timezone").notNull().default("America/Fortaleza"),
    status: text("status").notNull().default("active"), // active | suspended
    suspendedReason: text("suspended_reason"),
    planId: text("plan_id")
      .notNull()
      .references(() => plans.id),
    // Feature flags de modalidades (selos é o padrão; pontos e cashback desligados por padrão)
    enablePoints: boolean("enable_points").notNull().default(false),
    enableCashback: boolean("enable_cashback").notNull().default(false),
    pointsPerReal: integer("points_per_real").notNull().default(1),
    cashbackPercentBps: integer("cashback_percent_bps").notNull().default(0), // ex.: 500 = 5,00%
    creditValidityDays: integer("credit_validity_days").notNull().default(90),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tenants_status_idx").on(t.status)],
);

export const memberships = pgTable(
  "memberships",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("staff"), // owner | manager | staff
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("memberships_tenant_user_uniq").on(t.tenantId, t.userId),
    index("memberships_user_idx").on(t.userId),
  ],
);

export const invitations = pgTable(
  "invitations",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role").notNull().default("staff"), // manager | staff
    token: text("token").notNull().unique(),
    invitedByUserId: text("invited_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("pending"), // pending | accepted | revoked | expired
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("invitations_tenant_idx").on(t.tenantId)],
);

export const customers = pgTable(
  "customers",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    publicCode: text("public_code").notNull().unique(),
    displayName: text("display_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    marketingConsent: boolean("marketing_consent").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("customers_tenant_user_uniq").on(t.tenantId, t.userId),
    index("customers_tenant_idx").on(t.tenantId),
    index("customers_user_idx").on(t.userId),
  ],
);

export const campaigns = pgTable(
  "campaigns",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    rewardTitle: text("reward_title").notNull(),
    rewardDescription: text("reward_description"),
    stampsRequired: integer("stamps_required").notNull().default(10),
    cardColor: text("card_color").notNull().default("#14161A"),
    stampColor: text("stamp_color").notNull().default("#14B8A6"),
    stampIcon: text("stamp_icon").notNull().default("wrench"),
    rulesText: text("rules_text"),
    eligibilityCriteria: text("eligibility_criteria"),
    maxStampsPerDay: integer("max_stamps_per_day").notNull().default(3),
    allowMultipleCycles: boolean("allow_multiple_cycles").notNull().default(true),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    joinCode: text("join_code").notNull().unique(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("campaigns_tenant_idx").on(t.tenantId)],
);

export const loyaltyCards = pgTable(
  "loyalty_cards",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    cycleNumber: integer("cycle_number").notNull().default(1),
    stampsCount: integer("stamps_count").notNull().default(0),
    status: text("status").notNull().default("active"), // active | completed | closed
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("loyalty_cards_campaign_customer_cycle_uniq").on(
      t.campaignId,
      t.customerId,
      t.cycleNumber,
    ),
    index("loyalty_cards_tenant_idx").on(t.tenantId),
    index("loyalty_cards_customer_idx").on(t.customerId),
  ],
);

export const stamps = pgTable(
  "stamps",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    cardId: text("card_id")
      .notNull()
      .references(() => loyaltyCards.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    issuedByUserId: text("issued_by_user_id")
      .notNull()
      .references(() => user.id),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    note: text("note"),
    source: text("source").notNull().default("manual"), // qr | manual
    reversedAt: timestamp("reversed_at", { withTimezone: true }),
    reversedByUserId: text("reversed_by_user_id").references(() => user.id),
    reversalReason: text("reversal_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("stamps_tenant_created_idx").on(t.tenantId, t.createdAt),
    index("stamps_card_idx").on(t.cardId),
    index("stamps_customer_idx").on(t.customerId),
  ],
);

export const rewards = pgTable(
  "rewards",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    cardId: text("card_id")
      .notNull()
      .references(() => loyaltyCards.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    tierThreshold: integer("tier_threshold"),
    redeemCode: text("redeem_code").notNull().unique(),
    status: text("status").notNull().default("available"), // available | redeemed | cancelled
    unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
    redeemedByUserId: text("redeemed_by_user_id").references(() => user.id),
    idempotencyKey: text("idempotency_key").unique(),
    note: text("note"),
  },
  (t) => [
    index("rewards_tenant_status_idx").on(t.tenantId, t.status),
    index("rewards_customer_idx").on(t.customerId),
  ],
);

export const ephemeralTokens = pgTable(
  "ephemeral_tokens",
  {
    jti: text("jti").primaryKey(),
    tenantId: text("tenant_id").notNull(),
    kind: text("kind").notNull(), // customer_qr | reward_qr
    subjectId: text("subject_id").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ephemeral_tokens_exp_idx").on(t.expiresAt)],
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .unique()
      .references(() => tenants.id, { onDelete: "cascade" }),
    planId: text("plan_id")
      .notNull()
      .references(() => plans.id),
    billingCycle: text("billing_cycle").notNull().default("monthly"), // monthly | yearly
    status: text("status").notNull().default("trialing"), // trialing | active | past_due | cancelled
    provider: text("provider").notNull().default("sandbox_simulated"), // mercadopago_sandbox | sandbox_simulated
    externalId: text("external_id"),
    currentPeriodStart: timestamp("current_period_start", { withTimezone: true })
      .notNull()
      .defaultNow(),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("subscriptions_status_idx").on(t.status)],
);

export const payments = pgTable(
  "payments",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    subscriptionId: text("subscription_id").references(() => subscriptions.id, {
      onDelete: "set null",
    }),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("BRL"),
    status: text("status").notNull(), // paid | pending | failed | refunded
    provider: text("provider").notNull().default("sandbox_simulated"),
    externalId: text("external_id"),
    description: text("description"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payments_tenant_idx").on(t.tenantId)],
);

export const webhookEvents = pgTable("webhook_events", {
  id: text("id").primaryKey(),
  provider: text("provider").notNull(),
  eventId: text("event_id").notNull().unique(),
  eventType: text("event_type").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id"),
    actorUserId: text("actor_user_id"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("audit_logs_tenant_created_idx").on(t.tenantId, t.createdAt),
    index("audit_logs_action_idx").on(t.action),
  ],
);

export const localOutboxEmails = pgTable("local_outbox_emails", {
  id: text("id").primaryKey(),
  toEmail: text("to_email").notNull(),
  subject: text("subject").notNull(),
  textBody: text("text_body").notNull(),
  htmlBody: text("html_body"),
  status: text("status").notNull().default("queued_local"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// V1.2.1 — Web Push VAPID (consentimento, limite de frequência e deduplicação)
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tenantId: text("tenant_id").references(() => tenants.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    active: boolean("active").notNull().default(true),
    birthdayConsent: boolean("birthday_consent").notNull().default(false),
    birthdayMonthDay: text("birthday_month_day"), // formato MM-DD opcional
    consentGrantedAt: timestamp("consent_granted_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("push_subscriptions_user_idx").on(t.userId)],
);

export const pushNotificationsLog = pgTable(
  "push_notifications_log",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tenantId: text("tenant_id").references(() => tenants.id, { onDelete: "cascade" }),
    category: text("category").notNull(), // new_stamp | reward_available | reward_expiring | inactive_customer | birthday
    dedupKey: text("dedup_key").notNull().unique(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    status: text("status").notNull().default("queued_local"), // queued_local | sent | skipped_rate_limit | skipped_no_consent
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("push_notifications_log_user_idx").on(t.userId, t.createdAt)],
);

// V1.2.2 — Múltiplas recompensas / níveis por campanha
export const campaignRewards = pgTable(
  "campaign_rewards",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    stampsThreshold: integer("stamps_threshold").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("campaign_rewards_campaign_threshold_uniq").on(t.campaignId, t.stampsThreshold),
    index("campaign_rewards_tenant_idx").on(t.tenantId),
  ],
);

// V1.2.3 — Contas e razão contábil de Pontos & Cashback (crédito interno não sacável)
export const walletAccounts = pgTable(
  "wallet_accounts",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    pointsBalance: integer("points_balance").notNull().default(0),
    cashbackBalanceCents: integer("cashback_balance_cents").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("wallet_accounts_tenant_customer_uniq").on(t.tenantId, t.customerId)],
);

export const walletLedger = pgTable(
  "wallet_ledger",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    accountId: text("account_id")
      .notNull()
      .references(() => walletAccounts.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(), // points_earn | points_redeem | points_reverse | cashback_earn | cashback_redeem | cashback_reverse
    amount: integer("amount").notNull(), // positivo ou negativo; pontos inteiros ou centavos BRL
    purchaseAmountCents: integer("purchase_amount_cents"),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    note: text("note"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    actorUserId: text("actor_user_id").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("wallet_ledger_tenant_customer_idx").on(t.tenantId, t.customerId),
    index("wallet_ledger_created_idx").on(t.createdAt),
  ],
);
