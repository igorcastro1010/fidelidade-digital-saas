import { provisionFirstAdmin } from "../scripts/provision-admin";
import { readCatalog } from "../scripts/check-homologation";
import { sql } from "drizzle-orm";
import assert from "node:assert/strict";
import { postgresPool, ensureDbReady, resetTestDb, runRawSql } from "@/db";
import { migrateSchema } from "@/db/migrate-sql";
import { rewards, stamps, loyaltyCards } from "@/db/schema";
import { resolveTenantContext } from "@/lib/auth-guard";
import { issueStamp } from "@/services/stamp-service";
import { redeemReward } from "@/services/reward-service";

async function verify() {
  const { GITHUB_ACTIONS, PG_TEST_PORT, GITHUB_RUN_ID } = process.env;
  assert(GITHUB_ACTIONS === "true" && PG_TEST_PORT && /^\d+$/.test(PG_TEST_PORT));
  assert(GITHUB_RUN_ID && /^\d+$/.test(GITHUB_RUN_ID));
  process.env.DATABASE_URL = `postgres://postgres:${GITHUB_RUN_ID}@127.0.0.1:${PG_TEST_PORT}/seloo_ci`;
  const db = await ensureDbReady();
  const initial = await db.execute(sql`select to_regclass('public.plans') as relation`);
  assert.equal(initial.rows[0].relation, null);
  await migrateSchema();
  await migrateSchema();
  await runRawSql(`
    INSERT INTO "user" (id,name,email) VALUES ('a','A','a@example.test'), ('b','B','b@example.test');
    INSERT INTO plans (id,slug,name) VALUES ('p','plan','P');
    INSERT INTO tenants (id,slug,name,plan_id) VALUES ('t','test','T','p');
    INSERT INTO memberships (id,tenant_id,user_id,role) VALUES ('m','t','a','staff');
    INSERT INTO customers (id,tenant_id,user_id,public_code,display_name,email)
      VALUES ('c','t','b','test','B','b@example.test');
    INSERT INTO campaigns (id,tenant_id,name,reward_title,join_code,stamps_required,max_stamps_per_day)
      VALUES ('g','t','Demo','Prize','TEST',3,3);
    INSERT INTO loyalty_cards (id,tenant_id,campaign_id,customer_id) VALUES ('card','t','g','c');
  `);
  const ctx = await resolveTenantContext({ userId: "a", requestedTenantId: "t" });
  const issue = (idempotencyKey: string) => issueStamp(ctx, { cardId: "card", idempotencyKey });
  await Promise.all([issue("same-key"), issue("same-key")]);
  assert.equal((await db.select().from(stamps)).length, 1);
  const attempts = await Promise.allSettled(
    Array.from({ length: 6 }, (_, i) => issue("stamp-" + i)),
  );
  assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 2);
  assert.equal((await db.select().from(stamps)).length, 3);
  const prizes = await db.select().from(rewards);
  assert.equal(prizes.length, 1);
  const claims = await Promise.allSettled(
    Array.from({ length: 6 }, (_, i) =>
      redeemReward(ctx, { rewardId: prizes[0].id, idempotencyKey: "claim-" + i }),
    ),
  );
  assert.equal(claims.filter((r) => r.status === "fulfilled").length, 1);
  const cards = await db.select().from(loyaltyCards);
  assert.equal(cards.length, 2);
  assert.equal(cards.filter((c) => c.status === "active" && c.cycleNumber === 2).length, 1);
  const pool = postgresPool();
  const promote = () => provisionFirstAdmin(pool, "a", "operator@example.org");
  await runRawSql(`UPDATE "user" SET email='operator@example.org' WHERE id='a'`);
  await assert.rejects(promote());
  await runRawSql(`UPDATE "user" SET email_verified=true WHERE id='a'`);
  const promotions = await Promise.allSettled([promote(), promote()]);
  assert.equal(promotions.filter(result => result.status === "fulfilled").length, 1);
  const catalog = await readCatalog("seloo_ci");
  assert(catalog.includes("plan"));
  await resetTestDb();
  assert.deepEqual(await readCatalog("seloo_ci"), catalog);
  await assert.rejects(readCatalog("outro_banco"), assert.AssertionError);
}
verify()
  .catch((error) => {
    console.error(error instanceof Error ? error.name : "Postgres test failed");
    process.exitCode = 1;
  })
  .finally(resetTestDb);
