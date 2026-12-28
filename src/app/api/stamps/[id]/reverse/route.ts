import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import { reverseStamp } from "@/services/stamp-service";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const ctx = await requireTenantAccess({ allowedRoles: ["owner", "manager"] });
    const reversed = await reverseStamp(ctx, id, body);
    return Response.json({ stamp: reversed });
  } catch (err) {
    return jsonError(err);
  }
}
