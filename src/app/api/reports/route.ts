import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import { getTenantAnalytics, type ReportPeriod } from "@/services/analytics-service";

const ALLOWED_PERIODS = new Set<ReportPeriod>(["7d", "30d", "90d", "365d", "all"]);

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantAccess({ allowedRoles: ["owner", "manager"] });
    const url = new URL(req.url);
    const p = (url.searchParams.get("period") || "30d") as ReportPeriod;
    const period: ReportPeriod = ALLOWED_PERIODS.has(p) ? p : "30d";
    const data = await getTenantAnalytics(ctx, period);
    return Response.json(data);
  } catch (err) {
    return jsonError(err);
  }
}
