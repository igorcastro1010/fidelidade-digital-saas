import { cookies } from "next/headers";
import { ACTIVE_TENANT_COOKIE, jsonError, requireTenantAccess } from "@/lib/auth-guard";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { tenantId?: string };
    const ctx = await requireTenantAccess({ tenantId: body.tenantId ?? null });
    const store = await cookies();
    store.set(ACTIVE_TENANT_COOKIE, ctx.tenantId, {
      httpOnly: true,
      secure: process.env.BETTER_AUTH_URL?.startsWith("https://"),
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return Response.json({ tenantId: ctx.tenantId, slug: ctx.tenantSlug, name: ctx.tenantName });
  } catch (err) {
    return jsonError(err);
  }
}
