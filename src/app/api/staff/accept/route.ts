import { z } from "zod";
import { jsonError, requireSession } from "@/lib/auth-guard";
import { acceptInvitation } from "@/services/staff-service";

const acceptSchema = z.object({ token: z.string().min(6) });

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const body = acceptSchema.parse(await req.json());
    const result = await acceptInvitation(session.userId, body.token);
    return Response.json(result);
  } catch (err) {
    return jsonError(err);
  }
}
