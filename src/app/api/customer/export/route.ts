import { jsonError, requireSession } from "@/lib/auth-guard";
import { exportCustomerData } from "@/services/wallet-service";

export async function GET() {
  try {
    const session = await requireSession();
    const data = await exportCustomerData(session.userId);
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="seloo-meus-dados-lgpd.json"',
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
