import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import { createCampaign, listCampaigns } from "@/services/campaign-service";

export async function GET() {
  try {
    const ctx = await requireTenantAccess();
    const list = await listCampaigns(ctx);
    return Response.json({ campaigns: list });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const ctx = await requireTenantAccess({
      tenantId: typeof body.tenantId === "string" ? body.tenantId : null,
      allowedRoles: ["owner"],
    });
    const created = await createCampaign(ctx, body);
    return Response.json(created, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
