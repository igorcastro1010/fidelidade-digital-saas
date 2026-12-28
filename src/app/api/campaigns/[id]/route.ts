import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import { updateCampaign } from "@/services/campaign-service";

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const ctx = await requireTenantAccess({ allowedRoles: ["owner"] });
    const updated = await updateCampaign(ctx, id, body);
    return Response.json(updated);
  } catch (err) {
    return jsonError(err);
  }
}
