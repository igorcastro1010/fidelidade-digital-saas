import { jsonError, requireSession } from "@/lib/auth-guard";
import { getCustomerWallet } from "@/services/wallet-service";

export async function GET() {
  try {
    const session = await requireSession();
    const wallet = await getCustomerWallet(session.userId);
    return Response.json(wallet);
  } catch (err) {
    return jsonError(err);
  }
}
