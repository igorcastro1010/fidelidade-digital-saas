import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import { lookupRewardByCode } from "@/services/reward-service";

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantAccess();
    const url = new URL(req.url);
    const code = url.searchParams.get("code") || "";
    const reward = await lookupRewardByCode(ctx, code);
    return Response.json({ reward });
  } catch (err) {
    return jsonError(err);
  }
}
