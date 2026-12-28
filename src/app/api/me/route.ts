import { jsonError, listUserTenants, requireSession } from "@/lib/auth-guard";

export async function GET() {
  try {
    const session = await requireSession();
    const myTenants = await listUserTenants(session.userId);
    return Response.json({
      userId: session.userId,
      name: session.name,
      email: session.email,
      role: session.role,
      tenants: myTenants,
    });
  } catch (err) {
    return jsonError(err);
  }
}
