import { jsonError, requireSession } from "@/lib/auth-guard";
import {
  getUserPushStatus,
  subscribeUserPush,
  unsubscribeUserPush,
} from "@/services/push-service";

export async function GET() {
  try {
    const session = await requireSession();
    const status = await getUserPushStatus(session.userId);
    return Response.json(status);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const body = await req.json();
    const res = await subscribeUserPush(session.userId, body);
    return Response.json(res, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await requireSession();
    let endpoint: string | undefined;
    try {
      const body = (await req.json()) as { endpoint?: string };
      endpoint = body?.endpoint;
    } catch {
      endpoint = undefined;
    }
    const res = await unsubscribeUserPush(session.userId, endpoint);
    return Response.json(res);
  } catch (err) {
    return jsonError(err);
  }
}
