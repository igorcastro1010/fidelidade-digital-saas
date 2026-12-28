import { cookies } from "next/headers";
import {
  ACTIVE_TENANT_COOKIE,
  jsonError,
  listUserTenants,
  requireSession,
  requireTenantAccess,
} from "@/lib/auth-guard";
import {
  createTenantForUser,
  getTenantDetails,
  updateTenantSettings,
} from "@/services/tenant-service";

export async function GET() {
  try {
    const session = await requireSession();
    const myTenants = await listUserTenants(session.userId);
    let current = null;
    if (myTenants.length > 0) {
      const ctx = await requireTenantAccess();
      current = await getTenantDetails(ctx);
    }
    return Response.json({ tenants: myTenants, current });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const body = await req.json();
    const tenant = await createTenantForUser(session.userId, body);
    const store = await cookies();
    store.set(ACTIVE_TENANT_COOKIE, tenant.id, {
      httpOnly: true,
      secure: process.env.BETTER_AUTH_URL?.startsWith("https://"),
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return Response.json(tenant, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const ctx = await requireTenantAccess({
      tenantId: typeof body.tenantId === "string" ? body.tenantId : null,
      allowedRoles: ["owner"],
    });
    const updated = await updateTenantSettings(ctx, body);
    return Response.json(updated);
  } catch (err) {
    return jsonError(err);
  }
}
