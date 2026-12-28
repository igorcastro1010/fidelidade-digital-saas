import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { plans, tenants } from "@/db/schema";
import { AppError, jsonError, requireTenantAccess } from "@/lib/auth-guard";
import { exportTenantReportCsv, type ReportPeriod } from "@/services/analytics-service";

const ALLOWED_PERIODS = new Set<ReportPeriod>(["7d", "30d", "90d", "365d", "all"]);

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantAccess({ allowedRoles: ["owner", "manager"] });
    const db = await ensureDbReady();
    const [planRow] = await db
      .select({ allowCsvExport: plans.allowCsvExport, name: plans.name })
      .from(tenants)
      .innerJoin(plans, eq(plans.id, tenants.planId))
      .where(eq(tenants.id, ctx.tenantId))
      .limit(1);

    if (!planRow?.allowCsvExport) {
      throw new AppError(
        `Exportação CSV disponível a partir do plano Profissional (atual: ${planRow?.name ?? "Gratuito"}).`,
        403,
        "PLAN_FEATURE_LOCKED",
      );
    }

    const url = new URL(req.url);
    const p = (url.searchParams.get("period") || "30d") as ReportPeriod;
    const period: ReportPeriod = ALLOWED_PERIODS.has(p) ? p : "30d";
    const csv = await exportTenantReportCsv(ctx, period);
    return new Response("\uFEFF" + csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="seloo-relatorio-${ctx.tenantSlug}-${period}.csv"`,
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
