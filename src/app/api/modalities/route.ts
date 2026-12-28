import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import {
  getCustomerWalletLedger,
  getTenantModalitySettings,
  recordWalletMovement,
  updateTenantModalitySettings,
} from "@/services/loyalty-modes-service";

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantAccess();
    const url = new URL(req.url);
    const customerId = url.searchParams.get("customerId");
    const settings = await getTenantModalitySettings(ctx);
    if (customerId) {
      const ledger = await getCustomerWalletLedger(ctx, customerId);
      return Response.json({ settings, ...ledger });
    }
    return Response.json({ settings });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await requireTenantAccess({ allowedRoles: ["owner"] });
    const body = await req.json();
    const settings = await updateTenantModalitySettings(ctx, body);
    return Response.json({ settings });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantAccess();
    const body = await req.json();
    const result = await recordWalletMovement(ctx, body);
    return Response.json(result, { status: result.duplicate ? 200 : 201 });
  } catch (err) {
    return jsonError(err);
  }
}
