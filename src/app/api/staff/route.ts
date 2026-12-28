import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import {
  inviteStaff,
  listStaffAndInvitations,
  updateMemberRoleOrStatus,
} from "@/services/staff-service";

export async function GET() {
  try {
    const ctx = await requireTenantAccess({ allowedRoles: ["owner", "manager"] });
    const data = await listStaffAndInvitations(ctx);
    return Response.json(data);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const ctx = await requireTenantAccess({ allowedRoles: ["owner"] });
    const invite = await inviteStaff(ctx, body);
    return Response.json(invite, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as {
      membershipId?: string;
      role?: "manager" | "staff";
      active?: boolean;
    };
    if (!body.membershipId) {
      return Response.json({ error: "membershipId obrigatório" }, { status: 400 });
    }
    const ctx = await requireTenantAccess({ allowedRoles: ["owner"] });
    const res = await updateMemberRoleOrStatus(ctx, body.membershipId, {
      role: body.role,
      active: body.active,
    });
    return Response.json(res);
  } catch (err) {
    return jsonError(err);
  }
}
