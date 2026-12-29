import { DatabaseUnavailable } from "@/db/connection";
import { localDemo } from "@/lib/demo";
import { ZodError } from "zod";
import { cookies, headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { memberships, tenants, user } from "@/db/schema";
import { getAuth } from "@/lib/auth";

export const ACTIVE_TENANT_COOKIE = "seloo_active_tenant";

export type TenantRole = "owner" | "manager" | "staff";

export class AppError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "BAD_REQUEST") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface AuthenticatedSession {
  userId: string;
  email: string;
  name: string;
  role: string; // "user" | "superadmin"
}

export interface TenantContext {
  userId: string;
  email: string;
  name: string;
  globalRole: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  tenantStatus: string;
  tenantTimezone: string;
  role: TenantRole;
}

export async function getSessionFromRequest(reqHeaders?: Headers): Promise<AuthenticatedSession | null> {
  const auth = await getAuth();
  const h = reqHeaders ?? (await headers());
  const session = await auth.api.getSession({ headers: h });
  if (!session?.user) return null;

  const db = await ensureDbReady();
  const [dbUser] = await db
    .select({ id: user.id, email: user.email, name: user.name, role: user.role })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);

  if (!dbUser || (!localDemo() && /\.demo$/i.test(dbUser.email))) return null;
  return {
    userId: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    role: dbUser.role,
  };
}

export async function requireSession(reqHeaders?: Headers): Promise<AuthenticatedSession> {
  const s = await getSessionFromRequest(reqHeaders);
  if (!s) {
    throw new AppError("Sessão necessária. Faça login para continuar.", 401, "UNAUTHORIZED");
  }
  return s;
}

export async function requireSuperAdmin(reqHeaders?: Headers): Promise<AuthenticatedSession> {
  const s = await requireSession(reqHeaders);
  if (s.role !== "superadmin") {
    throw new AppError("Acesso restrito ao administrador da plataforma.", 403, "FORBIDDEN");
  }
  return s;
}

const ROLE_WEIGHT: Record<TenantRole, number> = {
  staff: 1,
  manager: 2,
  owner: 3,
};

export async function resolveTenantContext(params: {
  userId: string;
  requestedTenantId?: string | null;
  allowedRoles?: TenantRole[];
}): Promise<TenantContext> {
  const db = await ensureDbReady();

  const [dbUser] = await db
    .select({ id: user.id, email: user.email, name: user.name, role: user.role })
    .from(user)
    .where(eq(user.id, params.userId))
    .limit(1);

  if (!dbUser) {
    throw new AppError("Usuário não encontrado.", 401, "UNAUTHORIZED");
  }

  const targetTenantId = params.requestedTenantId ?? null;
  if (!targetTenantId) {
    const rows = await db
      .select({
        tenantId: memberships.tenantId,
        role: memberships.role,
        tenantSlug: tenants.slug,
        tenantName: tenants.name,
        tenantStatus: tenants.status,
        tenantTimezone: tenants.timezone,
      })
      .from(memberships)
      .innerJoin(tenants, eq(tenants.id, memberships.tenantId))
      .where(and(eq(memberships.userId, params.userId), eq(memberships.active, true)))
      .limit(1);

    if (rows.length === 0) {
      throw new AppError("Nenhum estabelecimento vinculado a esta conta.", 403, "NO_TENANT");
    }
    const row = rows[0];
    const role = row.role as TenantRole;
    if (params.allowedRoles && !params.allowedRoles.includes(role)) {
      throw new AppError("Permissão insuficiente para esta ação.", 403, "FORBIDDEN");
    }
    return {
      userId: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      globalRole: dbUser.role,
      tenantId: row.tenantId,
      tenantSlug: row.tenantSlug,
      tenantName: row.tenantName,
      tenantStatus: row.tenantStatus,
      tenantTimezone: row.tenantTimezone,
      role,
    };
  }

  const [row] = await db
    .select({
      tenantId: memberships.tenantId,
      role: memberships.role,
      tenantSlug: tenants.slug,
      tenantName: tenants.name,
      tenantStatus: tenants.status,
      tenantTimezone: tenants.timezone,
    })
    .from(memberships)
    .innerJoin(tenants, eq(tenants.id, memberships.tenantId))
    .where(
      and(
        eq(memberships.userId, params.userId),
        eq(memberships.tenantId, targetTenantId),
        eq(memberships.active, true),
      ),
    )
    .limit(1);

  if (!row) {
    throw new AppError(
      "Acesso negado: você não pertence a este estabelecimento.",
      403,
      "TENANT_ISOLATION_DENIED",
    );
  }

  const role = row.role as TenantRole;
  if (params.allowedRoles && !params.allowedRoles.includes(role)) {
    throw new AppError("Permissão insuficiente para esta ação.", 403, "FORBIDDEN");
  }

  return {
    userId: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    globalRole: dbUser.role,
    tenantId: row.tenantId,
    tenantSlug: row.tenantSlug,
    tenantName: row.tenantName,
    tenantStatus: row.tenantStatus,
    tenantTimezone: row.tenantTimezone,
    role,
  };
}

export async function requireTenantAccess(options?: {
  tenantId?: string | null;
  allowedRoles?: TenantRole[];
  minRole?: TenantRole;
  reqHeaders?: Headers;
}): Promise<TenantContext> {
  const session = await requireSession(options?.reqHeaders);
  let requestedTenantId = options?.tenantId ?? null;
  if (!requestedTenantId) {
    try {
      const store = await cookies();
      requestedTenantId = store.get(ACTIVE_TENANT_COOKIE)?.value ?? null;
    } catch {
      requestedTenantId = null;
    }
  }

  let ctx: TenantContext;
  try {
    ctx = await resolveTenantContext({
      userId: session.userId,
      requestedTenantId,
      allowedRoles: options?.allowedRoles,
    });
  } catch (err) {
    // Se o cookie apontava para um tenant antigo sem vínculo, re-resolve apenas se não foi explicitamente passado
    if (!options?.tenantId && requestedTenantId && err instanceof AppError && err.code === "TENANT_ISOLATION_DENIED") {
      ctx = await resolveTenantContext({
        userId: session.userId,
        requestedTenantId: null,
        allowedRoles: options?.allowedRoles,
      });
    } else {
      throw err;
    }
  }

  if (options?.minRole && ROLE_WEIGHT[ctx.role] < ROLE_WEIGHT[options.minRole]) {
    throw new AppError("Permissão insuficiente para esta ação.", 403, "FORBIDDEN");
  }

  return ctx;
}

export async function listUserTenants(userId: string) {
  const db = await ensureDbReady();
  return db
    .select({
      tenantId: tenants.id,
      slug: tenants.slug,
      name: tenants.name,
      segment: tenants.segment,
      status: tenants.status,
      logoUrl: tenants.logoUrl,
      primaryColor: tenants.primaryColor,
      accentColor: tenants.accentColor,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(tenants, eq(tenants.id, memberships.tenantId))
    .where(and(eq(memberships.userId, userId), eq(memberships.active, true)));
}

export function jsonError(err: unknown): Response {
  if (err instanceof DatabaseUnavailable) {
    return Response.json({ error: err.message, code: "UNAVAILABLE" }, { status: 503 });
  }
  if (err instanceof AppError) {
    return Response.json({ error: err.message, code: err.code }, { status: err.status });
  }
  if (err instanceof ZodError || err instanceof SyntaxError) {
    return Response.json({ error: "Confira os dados informados.", code: "INVALID_INPUT" }, { status: 400 });
  }
  const incident = crypto.randomUUID();
  console.error("API error", incident, err instanceof Error ? err.name : "Unknown");
  return Response.json({ error: "Erro interno do servidor.", incident, code: "INTERNAL_ERROR" }, { status: 500 });
}
