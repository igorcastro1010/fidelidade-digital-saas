import { asc, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { plans } from "@/db/schema";

export async function GET() {
  const db = await ensureDbReady();
  const list = await db
    .select({
      id: plans.id,
      slug: plans.slug,
      name: plans.name,
      description: plans.description,
      priceMonthlyCents: plans.priceMonthlyCents,
      priceYearlyCents: plans.priceYearlyCents,
      maxCustomers: plans.maxCustomers,
      maxStaff: plans.maxStaff,
      maxCampaigns: plans.maxCampaigns,
      allowAdvancedReports: plans.allowAdvancedReports,
      allowCsvExport: plans.allowCsvExport,
      trialDays: plans.trialDays,
    })
    .from(plans)
    .where(eq(plans.active, true))
    .orderBy(asc(plans.sortOrder));
  return Response.json({ plans: list });
}
