"use client";

import * as React from "react";
import { ImagePlus, Loader2, Trash2, ZoomIn } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LogoUploader({
  logoUrl,
  onChange,
}: {
  logoUrl: string;
  onChange: (nextUrl: string) => void;
}) {
  const [rawImageSrc, setRawImageSrc] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [uploading, setUploading] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Formato inválido. Escolha PNG, JPG ou WebP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("O arquivo deve ter no máximo 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawImageSrc(reader.result);
        setZoom(1);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCropAndUpload = async () => {
    if (!rawImageSrc) return;
    setUploading(true);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Imagem inválida"));
        img.src = rawImageSrc;
      });

      const canvas = document.createElement("canvas");
      const size = 256;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas indisponível");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);

      const minSide = Math.min(img.width, img.height);
      const cropSide = minSide / zoom;
      const sx = (img.width - cropSide) / 2;
      const sy = (img.height - cropSide) / 2;
      ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/webp", 0.88),
      );
      if (!blob) throw new Error("Falha ao processar imagem.");

      const fd = new FormData();
      fd.append("file", new File([blob], "logo.webp", { type: "image/webp" }));
      const res = await fetch("/api/tenants/logo", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Erro ao enviar logo.");
        return;
      }
      onChange(json.logoUrl);
      setRawImageSrc(null);
      if (fileRef.current) fileRef.current.value = "";
      toast.success("Logo atualizada!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao processar logo.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-surface-muted/60 p-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-surface">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="Prévia da logo" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-6 w-6 text-muted-foreground" />
          )}
        </div>
        <div className="flex flex-1 flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
            <ImagePlus className="h-3.5 w-3.5" />
            {logoUrl ? "Substituir logo" : "Enviar logo"}
          </Button>
          {logoUrl && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() => onChange("")}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remover
            </Button>
          )}
        </div>
      </div>

      {rawImageSrc && (
        <div className="space-y-3 rounded-xl border border-border bg-surface p-3">
          <div className="flex items-center gap-4">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-border bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={rawImageSrc}
                alt="Recorte da logo"
                className="h-full w-full object-cover transition-transform"
                style={{ transform: `scale(${zoom})` }}
              />
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="logo-zoom" className="inline-flex items-center gap-1.5">
                <ZoomIn className="h-3.5 w-3.5" />
                Ajuste de recorte ({zoom.toFixed(1)}x)
              </Label>
              <input
                id="logo-zoom"
                type="range"
                min={1}
                max={2.4}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-accent"
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="accent"
                  disabled={uploading}
                  onClick={handleCropAndUpload}
                >
                  {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Aplicar recorte e salvar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setRawImageSrc(null)}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-1">
        <Label htmlFor="cfg-logo-url" className="text-[11px] text-muted-foreground">
          Ou informe uma URL HTTPS externa (PNG, JPG ou WebP — pronto para Cloudflare R2)
        </Label>
        <Input
          id="cfg-logo-url"
          placeholder="https://..."
          value={logoUrl.startsWith("data:") ? "" : logoUrl}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}
