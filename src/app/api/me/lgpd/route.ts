import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { user } from "@/db/schema";
import { jsonError, requireSession } from "@/lib/auth-guard";

export async function POST() {
  try {
    const session = await requireSession();
    const db = await ensureDbReady();
    await db
      .update(user)
      .set({ lgpdAcceptedAt: new Date(), updatedAt: new Date() })
      .where(eq(user.id, session.userId));
    return Response.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
