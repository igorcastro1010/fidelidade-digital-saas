import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import { lookupRewardByCode } from "@/services/reward-service";

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantAccess();
    const body = await req.json();
    const code = typeof body?.code === "string" ? body.code : "";
    const reward = await lookupRewardByCode(ctx, code);
    return Response.json({ reward });
  } catch (err) {
    return jsonError(err);
  }
}
