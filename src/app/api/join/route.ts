import { z } from "zod";
import { jsonError, requireSession } from "@/lib/auth-guard";
import { joinCampaignByCode } from "@/services/wallet-service";

const joinSchema = z.object({
  joinCode: z.string().trim().min(3),
  phone: z.string().trim().max(30).optional(),
  marketingConsent: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const body = joinSchema.parse(await req.json());
    const result = await joinCampaignByCode({
      userId: session.userId,
      joinCode: body.joinCode,
      phone: body.phone,
      marketingConsent: body.marketingConsent,
    });
    return Response.json(result, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
