import { jsonError, requireSession } from "@/lib/auth-guard";
import { deleteAndAnonymizeCustomerAccount } from "@/services/wallet-service";

export async function DELETE() {
  try {
    const session = await requireSession();
    const result = await deleteAndAnonymizeCustomerAccount(session.userId);
    return Response.json(result);
  } catch (err) {
    return jsonError(err);
  }
}
