import { jsonError, requireSuperAdmin } from "@/lib/auth-guard";
import {
  getAdminOverview,
  toggleTenantStatus,
  updatePlanConfig,
} from "@/services/admin-service";

export async function GET() {
  try {
    await requireSuperAdmin();
    const data = await getAdminOverview();
    return Response.json(data);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireSuperAdmin();
    const body = (await req.json()) as {
      kind?: "tenant" | "plan";
      id?: string;
      status?: "active" | "suspended";
      reason?: string;
      plan?: Record<string, unknown>;
    };
    if (!body.kind || !body.id) {
      return Response.json({ error: "kind e id obrigatórios" }, { status: 400 });
    }
    if (body.kind === "tenant") {
      if (body.status !== "active" && body.status !== "suspended") {
        return Response.json({ error: "status inválido" }, { status: 400 });
      }
      const res = await toggleTenantStatus(admin.userId, body.id, body.status, body.reason);
      return Response.json(res);
    }
    const res = await updatePlanConfig(admin.userId, body.id, body.plan ?? {});
    return Response.json(res);
  } catch (err) {
    return jsonError(err);
  }
}
