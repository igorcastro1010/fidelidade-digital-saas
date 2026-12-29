import { jsonError } from "@/lib/auth-guard";
import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    return await toNextJsHandler(await getAuth()).GET(request);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    return await toNextJsHandler(await getAuth()).POST(request);
  } catch (error) {
    return jsonError(error);
  }
}
