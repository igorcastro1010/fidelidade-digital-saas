import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

const origin = "https://seloo-homologacao.vercel.app";
const run = process.env.SELOO_PROBE_ID;
const secret = process.env.SELOO_PROBE_PASSWORD;
const write = process.argv[2] === "--create";
let stage = "configuração";

async function session(profile) {
  const email = `hml-${run}-${profile}@example.test`;
  const password = createHmac("sha256", secret).update(email).digest("hex");
  const cookies = new Map();
  async function api(path, body, expected) {
    stage = profile + " " + path;
    const response = await fetch(origin + "/api/" + path, {
      method: body ? "POST" : "GET",
      redirect: "error",
      headers: {
        origin, "content-type": "application/json",
        cookie: Array.from(cookies, ([k, v]) => k + "=" + v).join("; "),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    stage += " HTTP " + response.status;
    for (const item of response.headers.getSetCookie()) {
      const [name, value] = item.split(";")[0].split("=");
      if (name.includes("session_token") && value) {
        assert(/; Secure/i.test(item) && /; HttpOnly/i.test(item) && /SameSite=Lax/i.test(item));
      }
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
    assert(expected ? response.status === expected : response.ok);
    if (path === "wallet") assert(response.headers.get("cache-control")?.includes("no-store"));
    return response.json();
  }
  const login = () => api("auth/sign-in/email", { email, password });
  const logout = () => api("auth/sign-out", {});
  if (write && !process.argv.includes("--existing-" + profile)) {
    await api("auth/sign-up/email", { email, password, name: "HML " + run + " " + profile });
    await logout();
  }
  await login();
  const me = await api("me");
  assert.equal(me.email, email);
  assert.equal(me.role, "user");
  return { api, login, logout, me };
}

async function main() {
  assert(/^[a-z0-9]{8,16}$/.test(run ?? "") && secret?.length >= 48);
  const owner = await session("loja");
  const other = await session("controle");
  await new Promise(resolve => setTimeout(resolve, 12000));
  const customer = await session("cliente");
  async function tenant(actor, label) {
    const name = "HML " + run + " " + label;
    if (!actor.me.tenants.length && write) return actor.api("tenants", { name }, 201);
    assert.equal(actor.me.tenants[0].name, name);
    return { id: actor.me.tenants[0].tenantId };
  }
  const shop = await tenant(owner, "Jack Motos");
  const control = await tenant(other, "Controle");
  assert.notEqual(shop.id, control.id);
  const name = "HML " + run + " Revisão";
  let campaign = (await owner.api("campaigns")).campaigns.find(c => c.name === name);
  if (!campaign && write) campaign = await owner.api("campaigns", {
    name, rewardTitle: "Benefício sintético", stampsRequired: 3,
  }, 201);
  assert.equal(campaign.tenantId, shop.id);
  assert.equal((await other.api("campaigns")).campaigns.length, 0);
  await other.api("campaigns", { tenantId: shop.id }, 403);
  await customer.api("admin", undefined, 403);
  let wallet = await customer.api("wallet");
  if (write && !wallet.cards.length) {
    await customer.api("join", { joinCode: campaign.joinCode, marketingConsent: false }, 201);
    wallet = await customer.api("wallet");
  }
  const card = wallet.cards[0];
  assert.equal(card.campaignId, campaign.id);
  if (write && !card.stampsCount) {
    await owner.api("stamps", { campaignId: campaign.id, qrToken: card.qrToken,
      source: "qr", idempotencyKey: "hml-" + run, note: "HML " + run }, 201);
  }
  await customer.logout();
  await customer.api("me", undefined, 401);
  await customer.login();
  wallet = await customer.api("wallet");
  assert.equal(wallet.cards[0].cardId, card.cardId);
  assert.equal(wallet.cards[0].stampsCount, 1);
  assert.equal(wallet.history.length, 1);
  assert.equal(wallet.history[0].note, "HML " + run);
  assert.equal(wallet.history[0].source, "qr");
  assert.equal((await owner.api("stamps")).stamps.length, 1);
  assert.equal((await other.api("stamps")).stamps.length, 0);
  for (const actor of [customer, owner, other]) await actor.logout();
  console.log("HML", run, "OK • HTTPS, sessões, isolamento, cartão, selo e histórico", write ? "criação" : "releitura");
}

main().catch(() => {
  console.error("Verificação interrompida em", stage);
  process.exitCode = 1;
});
