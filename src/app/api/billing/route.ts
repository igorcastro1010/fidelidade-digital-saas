import { z } from "zod";
import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import {
  cancelTenantSubscription,
  changeTenantPlan,
  getTenantBillingOverview,
} from "@/services/billing-service";

const changeSchema = z.object({
  planId: z.string().min(1),
  billingCycle: z.enum(["monthly", "yearly"]).default("monthly"),
});

export async function GET() {
  try {
    const ctx = await requireTenantAccess({ allowedRoles: ["owner", "manager"] });
    const data = await getTenantBillingOverview(ctx);
    return Response.json(data);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantAccess({ allowedRoles: ["owner"] });
    const body = changeSchema.parse(await req.json());
    const result = await changeTenantPlan(ctx, body);
    return Response.json(result);
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE() {
  try {
    const ctx = await requireTenantAccess({ allowedRoles: ["owner"] });
    const result = await cancelTenantSubscription(ctx);
    return Response.json(result);
  } catch (err) {
    return jsonError(err);
  }
}
