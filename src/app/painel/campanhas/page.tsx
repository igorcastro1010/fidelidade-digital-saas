"use client";

import * as React from "react";
import { Plus, QrCode } from "lucide-react";
import { toast } from "sonner";
import { LoyaltyCard } from "@/components/loyalty/loyalty-card";
import { PanelShell } from "@/components/loyalty/panel-shell";
import { QrCodeDisplay } from "@/components/loyalty/qr-code-display";
import { STAMP_ICON_OPTIONS } from "@/components/loyalty/stamp-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CampaignRow {
  id: string;
  name: string;
  rewardTitle: string;
  stampsRequired: number;
  cardColor: string;
  stampColor: string;
  stampIcon: string;
  maxStampsPerDay: number;
  allowMultipleCycles: boolean;
  validUntil: string | null;
  joinCode: string;
  active: boolean;
}

export default function CampanhasPage() {
  const [campaigns, setCampaigns] = React.useState<CampaignRow[]>([]);
  const [tenantName, setTenantName] = React.useState("Minha Empresa");
  const [tenantSlug, setTenantSlug] = React.useState("");
  const [openCreate, setOpenCreate] = React.useState(false);
  const [qrCampaign, setQrCampaign] = React.useState<CampaignRow | null>(null);

  const [name, setName] = React.useState("");
  const [rewardTitle, setRewardTitle] = React.useState("");
  const [stampsRequired, setStampsRequired] = React.useState(10);
  const [cardColor, setCardColor] = React.useState("#14161A");
  const [stampColor, setStampColor] = React.useState("#14B8A6");
  const [stampIcon, setStampIcon] = React.useState("star");
  const [rulesText, setRulesText] = React.useState("");
  const [maxStampsPerDay, setMaxStampsPerDay] = React.useState(2);
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    const [tRes, cRes] = await Promise.all([fetch("/api/tenants"), fetch("/api/campaigns")]);
    if (tRes.ok) {
      const t = await tRes.json();
      if (t.current) {
        setTenantName(t.current.name);
        setTenantSlug(t.current.slug);
      }
    }
    if (cRes.ok) {
      const c = await cRes.json();
      setCampaigns(c.campaigns || []);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/tenants"), fetch("/api/campaigns")]).then(async ([tRes, cRes]) => {
      if (!active) return;
      if (tRes.ok) {
        const t = await tRes.json();
        if (active && t.current) {
          setTenantName(t.current.name);
          setTenantSlug(t.current.slug);
        }
      }
      if (cRes.ok) {
        const c = await cRes.json();
        if (active) setCampaigns(c.campaigns || []);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          rewardTitle,
          stampsRequired,
          cardColor,
          stampColor,
          stampIcon,
          rulesText,
          maxStampsPerDay,
          allowMultipleCycles: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível criar campanha.");
        return;
      }
      toast.success("Campanha criada!");
      setOpenCreate(false);
      setName("");
      setRewardTitle("");
      setRulesText("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <PanelShell
      title="Campanhas e cartões"
      subtitle="Personalize regras, visual e QR Code de adesão."
      headerRight={
        <Button size="sm" variant="accent" onClick={() => setOpenCreate(true)}>
          <Plus className="h-4 w-4" />
          Nova campanha
        </Button>
      }
    >
      {campaigns.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 py-12 text-center">
            <p className="text-sm text-muted-foreground">
              Você ainda não criou nenhuma campanha de fidelidade.
            </p>
            <Button variant="accent" onClick={() => setOpenCreate(true)}>
              Criar primeira campanha
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {campaigns.map((camp) => (
            <div key={camp.id} className="space-y-3">
              <LoyaltyCard
                tenantName={tenantName}
                campaignName={camp.name}
                rewardTitle={camp.rewardTitle}
                stampsCount={3}
                stampsRequired={camp.stampsRequired}
                cardColor={camp.cardColor}
                stampColor={camp.stampColor}
                stampIcon={camp.stampIcon}
                validUntil={camp.validUntil}
                compact
              />
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Badge variant={camp.active ? "success" : "default"}>
                    {camp.active ? "Ativa" : "Inativa"}
                  </Badge>
                  <span className="font-mono text-xs text-muted-foreground">{camp.joinCode}</span>
                </div>
                <Button size="sm" variant="outline" onClick={() => setQrCampaign(camp)}>
                  <QrCode className="h-3.5 w-3.5" />
                  QR de adesão
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={openCreate}
        onOpenChange={setOpenCreate}
        title="Nova campanha"
        description="A prévia é atualizada em tempo real enquanto você edita."
        className="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <LoyaltyCard
            tenantName={tenantName}
            campaignName={name || "Nome da campanha"}
            rewardTitle={rewardTitle || "Sua recompensa"}
            stampsCount={Math.min(3, stampsRequired)}
            stampsRequired={stampsRequired}
            cardColor={cardColor}
            stampColor={stampColor}
            stampIcon={stampIcon}
            compact
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="c-name">Nome da campanha</Label>
              <Input
                id="c-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Fidelidade Troca de Óleo"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-reward">Recompensa</Label>
              <Input
                id="c-reward"
                required
                value={rewardTitle}
                onChange={(e) => setRewardTitle(e.target.value)}
                placeholder="Ex.: 1 serviço grátis"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="c-req">Meta de selos</Label>
              <Input
                id="c-req"
                type="number"
                min={3}
                max={20}
                value={stampsRequired}
                onChange={(e) => setStampsRequired(Number(e.target.value) || 10)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-max">Limite/dia</Label>
              <Input
                id="c-max"
                type="number"
                min={1}
                max={20}
                value={maxStampsPerDay}
                onChange={(e) => setMaxStampsPerDay(Number(e.target.value) || 2)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-icon">Ícone</Label>
              <Select
                id="c-icon"
                value={stampIcon}
                onChange={(e) => setStampIcon(e.target.value)}
              >
                {STAMP_ICON_OPTIONS.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="c-bg">Cor do cartão</Label>
              <input
                id="c-bg"
                type="color"
                value={cardColor}
                onChange={(e) => setCardColor(e.target.value)}
                className="h-10 w-full cursor-pointer rounded-lg border border-border p-1"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-stamp">Cor dos selos</Label>
              <input
                id="c-stamp"
                type="color"
                value={stampColor}
                onChange={(e) => setStampColor(e.target.value)}
                className="h-10 w-full cursor-pointer rounded-lg border border-border p-1"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="c-rules">Regulamento (opcional)</Label>
            <Textarea
              id="c-rules"
              value={rulesText}
              onChange={(e) => setRulesText(e.target.value)}
              placeholder="Condições de participação e uso da recompensa."
            />
          </div>

          <Button type="submit" variant="accent" className="w-full" disabled={saving}>
            Salvar campanha
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(qrCampaign)}
        onOpenChange={(open) => {
          if (!open) setQrCampaign(null);
        }}
        title={qrCampaign ? `QR de adesão — ${qrCampaign.name}` : "QR de adesão"}
        description="Exiba este QR Code no balcão para que os clientes entrem na campanha."
      >
        {qrCampaign && (
          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <QrCodeDisplay
              value={
                typeof window !== "undefined"
                  ? `${window.location.origin}/c/${tenantSlug}`
                  : `/c/${tenantSlug}`
              }
              size={220}
              label="QR de adesão da campanha"
            />
            <div className="space-y-1">
              <p className="font-mono text-sm font-semibold">{qrCampaign.joinCode}</p>
              <p className="text-xs text-muted-foreground">/c/{tenantSlug}</p>
            </div>
          </div>
        )}
      </Dialog>
    </PanelShell>
  );
}
