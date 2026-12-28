import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import {
  deleteCampaignRewardTier,
  listCampaignRewardTiers,
  upsertCampaignRewardTier,
} from "@/services/campaign-rewards-service";

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantAccess();
    const url = new URL(req.url);
    const campaignId = url.searchParams.get("campaignId") || "";
    const tiers = await listCampaignRewardTiers(ctx.tenantId, campaignId);
    return Response.json({ tiers });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantAccess({ allowedRoles: ["owner"] });
    const body = await req.json();
    const tiers = await upsertCampaignRewardTier(ctx, body);
    return Response.json({ tiers }, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const ctx = await requireTenantAccess({ allowedRoles: ["owner"] });
    const url = new URL(req.url);
    const id = url.searchParams.get("id") || "";
    const res = await deleteCampaignRewardTier(ctx, id);
    return Response.json(res);
  } catch (err) {
    return jsonError(err);
  }
}
