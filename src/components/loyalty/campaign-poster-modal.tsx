"use client";

import * as React from "react";
import { Download, Gift, Printer } from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getInitials } from "@/lib/utils";

export interface PosterCampaign {
  id: string;
  name: string;
  rewardTitle: string;
  stampsRequired: number;
  cardColor: string;
  stampColor: string;
  joinCode: string;
}

export function CampaignPosterModal({
  open,
  onOpenChange,
  campaign,
  tenantName,
  tenantSlug,
  tenantLogoUrl,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign: PosterCampaign | null;
  tenantName: string;
  tenantSlug: string;
  tenantLogoUrl?: string | null;
}) {
  const [paper, setPaper] = React.useState<"A4" | "A5">("A4");
  const [ctaText, setCtaText] = React.useState("Aponte a câmera e participe grátis");
  const [bgOverride, setBgOverride] = React.useState<{ id: string; color: string } | null>(null);
  const [accentOverride, setAccentOverride] = React.useState<{ id: string; color: string } | null>(
    null,
  );
  const [qrUrl, setQrUrl] = React.useState("");

  const bgColor =
    campaign && bgOverride?.id === campaign.id ? bgOverride.color : campaign?.cardColor || "#14161A";
  const accentColor =
    campaign && accentOverride?.id === campaign.id
      ? accentOverride.color
      : campaign?.stampColor || "#14B8A6";

  const setBgColor = (color: string) => {
    if (campaign) setBgOverride({ id: campaign.id, color });
  };
  const setAccentColor = (color: string) => {
    if (campaign) setAccentOverride({ id: campaign.id, color });
  };

  const joinUrl =
    typeof window !== "undefined" && tenantSlug
      ? `${window.location.origin}/c/${tenantSlug}`
      : `https://seloo.local/c/${tenantSlug}`;

  React.useEffect(() => {
    if (!open || !campaign || !tenantSlug) return;
    let active = true;
    QRCode.toDataURL(joinUrl, {
      width: 640,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#111214", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [open, campaign, tenantSlug, joinUrl]);

  const handlePrint = () => {
    const styleId = "seloo-page-size-style";
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@page { size: ${paper} portrait; margin: 0; }`;
    window.print();
  };

  const handleDownloadHtmlPdfReady = async () => {
    if (!campaign || !qrUrl) {
      toast.error("Aguarde o QR Code carregar.");
      return;
    }
    const w = paper === "A4" ? "210mm" : "148mm";
    const h = paper === "A4" ? "297mm" : "210mm";
    const safeTitle = campaign.name.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeReward = campaign.rewardTitle.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeTenant = tenantName.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeCta = ctaText.replace(/</g, "&lt;").replace(/>/g, "&gt;");

    // Abre janela limpa formatada em A4/A5 para impressão ou "Salvar como PDF"
    const win = window.open("", "_blank", "width=820,height=980");
    if (!win) {
      toast.info("Permita pop-ups para exportar o PDF ou use o botão Imprimir.");
      return;
    }
    win.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Cartaz ${safeTenant} — ${safeTitle} (${paper})</title>
<style>
  @page { size: ${paper} portrait; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; background: #e5e5e5; }
  .sheet {
    width: ${w}; height: ${h}; background: ${bgColor}; color: #ffffff;
    display: flex; flex-direction: column; align-items: center; justify-content: space-between;
    padding: ${paper === "A4" ? "24mm 18mm" : "15mm 12mm"}; text-align: center;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .badge { padding: 8px 18px; border-radius: 999px; background: rgba(255,255,255,0.12); font-size: ${paper === "A4" ? "14px" : "12px"}; letter-spacing: 0.08em; text-transform: uppercase; }
  h1 { font-size: ${paper === "A4" ? "44px" : "30px"}; line-height: 1.1; margin-top: 12px; }
  .reward { margin-top: 14px; font-size: ${paper === "A4" ? "24px" : "18px"}; color: ${accentColor}; font-weight: 700; }
  .qr-box { background: #fff; padding: ${paper === "A4" ? "18px" : "12px"}; border-radius: 24px; }
  .qr-box img { display: block; width: ${paper === "A4" ? "95mm" : "68mm"}; height: ${paper === "A4" ? "95mm" : "68mm"}; }
  .cta { font-size: ${paper === "A4" ? "22px" : "16px"}; font-weight: 600; margin-top: 16px; }
  .code { font-family: ui-monospace, monospace; font-size: ${paper === "A4" ? "16px" : "13px"}; opacity: 0.8; margin-top: 8px; }
  .foot { font-size: 12px; opacity: 0.65; }
  @media print { body { background: transparent; } }
</style>
</head>
<body>
  <div class="sheet">
    <div>
      ${tenantLogoUrl ? `<img src="${tenantLogoUrl}" alt="${safeTenant}" style="max-height:${paper === "A4" ? "64px" : "44px"};margin:0 auto 14px;border-radius:12px;" />` : `<div class="badge">${safeTenant}</div>`}
      <h1>${safeTitle}</h1>
      <p class="reward">Complete ${campaign.stampsRequired} selos e ganhe: ${safeReward}</p>
    </div>
    <div>
      <div class="qr-box"><img src="${qrUrl}" alt="QR Code de adesão" /></div>
      <p class="cta">${safeCta}</p>
      <p class="code">Código: ${campaign.joinCode}</p>
    </div>
    <p class="foot">Cartão fidelidade digital Seloo · Sem baixar aplicativo</p>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 200); };</script>
</body>
</html>`);
    win.document.close();
  };

  if (!campaign) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Cartaz de adesão — ${campaign.name}`}
      description="Escolha o formato A4 ou A5, ajuste a chamada e imprima ou exporte em PDF."
      className="max-w-3xl"
    >
      <div className="grid gap-5 md:grid-cols-12">
        {/* Pré-visualização */}
        <div className="flex justify-center md:col-span-7">
          <div
            className="seloo-poster-print flex w-full flex-col items-center justify-between rounded-2xl border border-white/10 p-6 text-center text-white shadow-lg"
            style={{
              backgroundColor: bgColor,
              aspectRatio: paper === "A4" ? "210 / 297" : "148 / 210",
              maxWidth: paper === "A4" ? "340px" : "290px",
            }}
          >
            <div className="space-y-2">
              {tenantLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={tenantLogoUrl}
                  alt={tenantName}
                  className="mx-auto h-11 w-11 rounded-xl bg-white/10 object-cover"
                />
              ) : (
                <div
                  className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl text-xs font-bold"
                  style={{ backgroundColor: `${accentColor}30`, color: accentColor }}
                >
                  {getInitials(tenantName)}
                </div>
              )}
              <p className="text-[11px] tracking-widest text-white/70 uppercase">{tenantName}</p>
              <h3 className="text-xl leading-tight font-bold">{campaign.name}</h3>
              <p
                className="inline-flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: accentColor }}
              >
                <Gift className="h-3.5 w-3.5" />
                {campaign.stampsRequired} selos → {campaign.rewardTitle}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="inline-flex rounded-2xl bg-white p-2.5 shadow-md">
                {qrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrUrl}
                    alt="QR Code de adesão da campanha"
                    className="h-36 w-36 rounded-lg sm:h-40 sm:w-40"
                  />
                ) : (
                  <div className="h-36 w-36 animate-pulse rounded-lg bg-neutral-200" />
                )}
              </div>
              <p className="text-xs font-semibold text-white">{ctaText}</p>
              <p className="font-mono text-[11px] text-white/75">Código: {campaign.joinCode}</p>
            </div>

            <p className="text-[10px] text-white/55">
              Seloo · Cartão fidelidade digital sem aplicativo
            </p>
          </div>
        </div>

        {/* Controles */}
        <div className="space-y-4 md:col-span-5">
          <div className="space-y-1.5">
            <Label>Formato do papel</Label>
            <div className="grid grid-cols-2 gap-2">
              {(["A4", "A5"] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setPaper(fmt)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    paper === fmt
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border bg-surface text-foreground hover:bg-surface-muted"
                  }`}
                >
                  {fmt} ({fmt === "A4" ? "210×297 mm" : "148×210 mm"})
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="poster-cta">Chamada para participação</Label>
            <Input
              id="poster-cta"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              maxLength={80}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="poster-bg">Cor de fundo</Label>
              <input
                id="poster-bg"
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-10 w-full cursor-pointer rounded-lg border border-border p-1"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="poster-accent">Destaque</Label>
              <input
                id="poster-accent"
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-10 w-full cursor-pointer rounded-lg border border-border p-1"
              />
            </div>
          </div>

          <p className="rounded-xl bg-surface-muted px-3 py-2 font-mono text-[11px] break-all text-muted-foreground">
            Link no QR: {joinUrl}
          </p>

          <div className="space-y-2 pt-1">
            <Button variant="accent" className="w-full" onClick={handlePrint}>
              <Printer className="h-4 w-4" />
              Imprimir cartaz {paper}
            </Button>
            <Button variant="outline" className="w-full" onClick={handleDownloadHtmlPdfReady}>
              <Download className="h-4 w-4" />
              Exportar em PDF ({paper})
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
