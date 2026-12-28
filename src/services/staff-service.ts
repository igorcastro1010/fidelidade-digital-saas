import crypto from "node:crypto";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { auditLogs, invitations, memberships, plans, tenants, user } from "@/db/schema";
import { AppError, type TenantContext } from "@/lib/auth-guard";
import { sendEmail } from "@/lib/email";
import { recordAuditLog } from "./audit-service";
import { assertTenantActive } from "./tenant-service";

export const inviteStaffSchema = z.object({
  email: z.string().trim().email("E-mail inválido"),
  role: z.enum(["manager", "staff"]).default("staff"),
});

export async function enforcePlanStaffLimit(tenantId: string) {
  const db = await ensureDbReady();
  const [row] = await db
    .select({ maxStaff: plans.maxStaff, planName: plans.name })
    .from(tenants)
    .innerJoin(plans, eq(plans.id, tenants.planId))
    .where(eq(tenants.id, tenantId))
    .limit(1);

  if (!row || row.maxStaff === null) return;

  const [{ activeMembers }] = await db
    .select({ activeMembers: count() })
    .from(memberships)
    .where(and(eq(memberships.tenantId, tenantId), eq(memberships.active, true)));

  if (Number(activeMembers) >= row.maxStaff) {
    throw new AppError(
      `Limite de ${row.maxStaff} membro(s) na equipe atingido no plano ${row.planName}.`,
      403,
      "PLAN_LIMIT_STAFF",
    );
  }
}

export async function listStaffAndInvitations(ctx: TenantContext) {
  if (ctx.role !== "owner" && ctx.role !== "manager") {
    throw new AppError("Permissão insuficiente para ver a equipe.", 403, "FORBIDDEN");
  }
  const db = await ensureDbReady();

  const members = await db
    .select({
      membershipId: memberships.id,
      userId: user.id,
      name: user.name,
      email: user.email,
      role: memberships.role,
      active: memberships.active,
      createdAt: memberships.createdAt,
    })
    .from(memberships)
    .innerJoin(user, eq(user.id, memberships.userId))
    .where(eq(memberships.tenantId, ctx.tenantId))
    .orderBy(desc(memberships.createdAt));

  const pendingInvites = await db
    .select({
      id: invitations.id,
      email: invitations.email,
      role: invitations.role,
      token: invitations.token,
      status: invitations.status,
      expiresAt: invitations.expiresAt,
      createdAt: invitations.createdAt,
    })
    .from(invitations)
    .where(eq(invitations.tenantId, ctx.tenantId))
    .orderBy(desc(invitations.createdAt))
    .limit(30);

  const logs = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      metadata: auditLogs.metadata,
      actorName: user.name,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .leftJoin(user, eq(user.id, auditLogs.actorUserId))
    .where(eq(auditLogs.tenantId, ctx.tenantId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(40);

  return { members, invitations: pendingInvites, auditLogs: logs };
}

export async function inviteStaff(ctx: TenantContext, rawInput: unknown) {
  if (ctx.role !== "owner") {
    throw new AppError("Apenas o proprietário pode convidar funcionários.", 403, "FORBIDDEN");
  }
  assertTenantActive(ctx.tenantStatus);
  const input = inviteStaffSchema.parse(rawInput);

  await enforcePlanStaffLimit(ctx.tenantId);

  const db = await ensureDbReady();
  const token = crypto.randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const id = crypto.randomUUID();

  await db.insert(invitations).values({
    id,
    tenantId: ctx.tenantId,
    email: input.email.toLowerCase(),
    role: input.role,
    token,
    invitedByUserId: ctx.userId,
    status: "pending",
    expiresAt,
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const inviteUrl = `${baseUrl}/convite/${token}`;
  await sendEmail({
    to: input.email,
    subject: `Convite para equipe ${ctx.tenantName} — Seloo`,
    text: `Você foi convidado(a) para atuar como ${input.role === "manager" ? "gerente" : "funcionário"} em ${ctx.tenantName}.\nAceite pelo link: ${inviteUrl}`,
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "staff.invited",
    entityType: "invitation",
    entityId: id,
    metadata: { email: input.email, role: input.role },
  });

  return { id, email: input.email, role: input.role, token, inviteUrl, expiresAt };
}

export async function acceptInvitation(userId: string, token: string) {
  const connection = await ensureDbReady();
  return connection.transaction(async (db) => {
    const [inv] = await db
      .select()
      .from(invitations)
      .where(eq(invitations.token, token.trim()))
      .limit(1)
      .for("update");

    if (!inv || inv.status !== "pending") {
      throw new AppError("Convite inválido ou já utilizado.", 404, "INVITE_INVALID");
    }
    if (inv.expiresAt.getTime() < Date.now()) {
      await db.update(invitations).set({ status: "expired" }).where(eq(invitations.id, inv.id));
      throw new AppError("Este convite expirou.", 400, "INVITE_EXPIRED");
    }

    const [recipient] = await db
      .select({ email: user.email })
      .from(user)
      .where(eq(user.id, userId));
    if (recipient?.email.toLowerCase() !== inv.email.toLowerCase()) {
      throw new AppError("Use a conta que recebeu o convite.", 403, "INVITE_RECIPIENT");
    }
    const [existing] = await db
      .select()
      .from(memberships)
      .where(and(eq(memberships.tenantId, inv.tenantId), eq(memberships.userId, userId)))
      .limit(1);

    if (existing) {
      await db
        .update(memberships)
        .set({ active: true, role: existing.role === "owner" ? "owner" : inv.role })
        .where(eq(memberships.id, existing.id));
    } else {
      await db.insert(memberships).values({
        id: crypto.randomUUID(),
        tenantId: inv.tenantId,
        userId,
        role: inv.role,
        active: true,
      });
    }

    await db
      .update(invitations)
      .set({ status: "accepted", acceptedAt: new Date() })
      .where(eq(invitations.id, inv.id));

    await db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      tenantId: inv.tenantId,
      actorUserId: userId,
      action: "staff.invite_accepted",
      entityType: "invitation",
      entityId: inv.id,
    });

    return { tenantId: inv.tenantId, role: inv.role };
  });
}

export async function updateMemberRoleOrStatus(
  ctx: TenantContext,
  membershipId: string,
  patch: { role?: "manager" | "staff"; active?: boolean },
) {
  if (ctx.role !== "owner") {
    throw new AppError("Apenas o proprietário pode gerenciar membros.", 403, "FORBIDDEN");
  }
  const db = await ensureDbReady();
  assertTenantActive(ctx.tenantStatus);
  z.object({ role: z.enum(["manager", "staff"]).optional(), active: z.boolean().optional() }).parse(
    patch,
  );
  const [target] = await db
    .select()
    .from(memberships)
    .where(and(eq(memberships.id, membershipId), eq(memberships.tenantId, ctx.tenantId)))
    .limit(1);

  if (!target) throw new AppError("Membro não encontrado.", 404, "NOT_FOUND");
  if (target.role === "owner") {
    throw new AppError(
      "Não é permitido alterar ou remover o proprietário principal.",
      400,
      "PROTECTED_OWNER",
    );
  }

  await db
    .update(memberships)
    .set({
      role: patch.role ?? target.role,
      active: patch.active ?? target.active,
    })
    .where(and(eq(memberships.id, membershipId), eq(memberships.tenantId, ctx.tenantId)));

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "staff.updated",
    entityType: "membership",
    entityId: membershipId,
    metadata: patch,
  });

  return { ok: true };
}
