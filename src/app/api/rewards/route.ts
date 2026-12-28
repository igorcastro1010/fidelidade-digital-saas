import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import { listTenantRewards, redeemReward } from "@/services/reward-service";

export async function GET() {
  try {
    const ctx = await requireTenantAccess();
    const list = await listTenantRewards(ctx);
    return Response.json({ rewards: list });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const ctx = await requireTenantAccess({
      tenantId: typeof body.tenantId === "string" ? body.tenantId : null,
    });
    const result = await redeemReward(ctx, body);
    return Response.json(result, { status: result.duplicate ? 200 : 201 });
  } catch (err) {
    return jsonError(err);
  }
}
