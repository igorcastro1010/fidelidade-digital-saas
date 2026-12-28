import { AppError, jsonError, requireTenantAccess } from "@/lib/auth-guard";
import { storeLogoAsset } from "@/lib/storage";
import { updateTenantSettings } from "@/services/tenant-service";

export async function POST(req: Request) {
  try {
    const ctx = await requireTenantAccess({ allowedRoles: ["owner"] });
    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      throw new AppError("Envie um arquivo de imagem no campo 'file'.", 400, "FILE_REQUIRED");
    }

    const arrayBuf = await file.arrayBuffer();
    const bytes = Buffer.from(arrayBuf);
    const stored = await storeLogoAsset({ tenantId: ctx.tenantId, bytes });
    const updated = await updateTenantSettings(ctx, { logoUrl: stored.logoUrl });

    return Response.json({
      logoUrl: updated.logoUrl,
      provider: stored.provider,
      mime: stored.mime,
    });
  } catch (err) {
    if (err instanceof Error && !(err instanceof AppError)) {
      return Response.json({ error: err.message, code: "INVALID_UPLOAD" }, { status: 400 });
    }
    return jsonError(err);
  }
}
