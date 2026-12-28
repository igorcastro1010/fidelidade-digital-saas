"use client";

import * as React from "react";
import { Pause, Pencil, Play, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { CampaignPosterModal } from "@/components/loyalty/campaign-poster-modal";
import { LoyaltyCard } from "@/components/loyalty/loyalty-card";
import { PanelShell } from "@/components/loyalty/panel-shell";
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
  rulesText: string | null;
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
  const [tenantLogoUrl, setTenantLogoUrl] = React.useState<string | null>(null);
  const [openModal, setOpenModal] = React.useState(false);
  const [editing, setEditing] = React.useState<CampaignRow | null>(null);
  const [posterCampaign, setPosterCampaign] = React.useState<CampaignRow | null>(null);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  const [name, setName] = React.useState("");
  const [rewardTitle, setRewardTitle] = React.useState("");
  const [stampsRequired, setStampsRequired] = React.useState(10);
  const [cardColor, setCardColor] = React.useState("#14161A");
  const [stampColor, setStampColor] = React.useState("#14B8A6");
  const [stampIcon, setStampIcon] = React.useState("star");
  const [rulesText, setRulesText] = React.useState("");
  const [maxStampsPerDay, setMaxStampsPerDay] = React.useState(2);
  const [validUntil, setValidUntil] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    const [tRes, cRes] = await Promise.all([fetch("/api/tenants"), fetch("/api/campaigns")]);
    if (tRes.ok) {
      const t = await tRes.json();
      if (t.current) {
        setTenantName(t.current.name);
        setTenantSlug(t.current.slug);
        setTenantLogoUrl(t.current.logoUrl ?? null);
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
          setTenantLogoUrl(t.current.logoUrl ?? null);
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

  const openCreateModal = () => {
    setEditing(null);
    setName("");
    setRewardTitle("");
    setStampsRequired(10);
    setCardColor("#14161A");
    setStampColor("#14B8A6");
    setStampIcon("star");
    setRulesText("");
    setMaxStampsPerDay(2);
    setValidUntil("");
    setOpenModal(true);
  };

  const openEditModal = (camp: CampaignRow) => {
    setEditing(camp);
    setName(camp.name);
    setRewardTitle(camp.rewardTitle);
    setStampsRequired(camp.stampsRequired);
    setCardColor(camp.cardColor);
    setStampColor(camp.stampColor);
    setStampIcon(camp.stampIcon);
    setRulesText(camp.rulesText || "");
    setMaxStampsPerDay(camp.maxStampsPerDay);
    setValidUntil(camp.validUntil ? camp.validUntil.slice(0, 10) : "");
    setOpenModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        rewardTitle,
        stampsRequired,
        cardColor,
        stampColor,
        stampIcon,
        rulesText: rulesText || null,
        maxStampsPerDay,
        validUntil: validUntil ? `${validUntil}T23:59:59.000Z` : null,
        allowMultipleCycles: editing ? editing.allowMultipleCycles : true,
      };
      const res = await fetch(editing ? `/api/campaigns/${editing.id}` : "/api/campaigns", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível salvar a campanha.");
        return;
      }
      toast.success(
        editing
          ? "Campanha atualizada! Histórico dos clientes preservado."
          : "Campanha criada!",
      );
      setOpenModal(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (camp: CampaignRow) => {
    setTogglingId(camp.id);
    try {
      const res = await fetch(`/api/campaigns/${camp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !camp.active }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível alterar o status.");
        return;
      }
      toast.success(camp.active ? "Campanha pausada." : "Campanha ativada!");
      await load();
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <PanelShell
      title="Campanhas e cartões"
      subtitle="Crie, edite, pause campanhas e imprima cartazes A4/A5 com QR Code."
      headerRight={
        <Button size="sm" variant="accent" onClick={openCreateModal}>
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
            <Button variant="accent" onClick={openCreateModal}>
              Criar primeira campanha
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {campaigns.map((camp) => (
            <div key={camp.id} className="space-y-3">
              <LoyaltyCard
                tenantName={tenantName}
                tenantLogoUrl={tenantLogoUrl}
                campaignName={camp.name}
                rewardTitle={camp.rewardTitle}
                stampsCount={3}
                stampsRequired={camp.stampsRequired}
                cardColor={camp.cardColor}
                stampColor={camp.stampColor}
                stampIcon={camp.stampIcon}
                validUntil={camp.validUntil}
                compact
                className={camp.active ? "" : "opacity-75 grayscale-[20%]"}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Badge variant={camp.active ? "success" : "amber"}>
                    {camp.active ? "Ativa" : "Pausada"}
                  </Badge>
                  <span className="font-mono text-xs text-muted-foreground">{camp.joinCode}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditModal(camp)}
                    aria-label={`Editar ${camp.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={togglingId === camp.id}
                    onClick={() => handleToggleActive(camp)}
                    aria-label={camp.active ? `Pausar ${camp.name}` : `Ativar ${camp.name}`}
                  >
                    {camp.active ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        Pausar
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        Ativar
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => setPosterCampaign(camp)}
                    aria-label={`Cartaz QR de ${camp.name}`}
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Cartaz QR
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={openModal}
        onOpenChange={setOpenModal}
        title={editing ? `Editar campanha — ${editing.name}` : "Nova campanha"}
        description={
          editing
            ? "O histórico e o progresso já registrados nos cartões dos clientes são preservados."
            : "A prévia é atualizada em tempo real enquanto você edita."
        }
        className="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <LoyaltyCard
            tenantName={tenantName}
            tenantLogoUrl={tenantLogoUrl}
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

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
            <div className="space-y-1.5">
              <Label htmlFor="c-valid">Validade</Label>
              <Input
                id="c-valid"
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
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

          {editing && (
            <p className="rounded-xl bg-amber-soft px-3 py-2 text-xs text-amber">
              Atenção: alterações de regras passam a valer para novas operações e não invalidam
              selos ou recompensas já concluídas.
            </p>
          )}

          <Button type="submit" variant="accent" className="w-full" disabled={saving}>
            {editing ? "Salvar alterações" : "Criar campanha"}
          </Button>
        </form>
      </Dialog>

      <CampaignPosterModal
        open={Boolean(posterCampaign)}
        onOpenChange={(open) => {
          if (!open) setPosterCampaign(null);
        }}
        campaign={posterCampaign}
        tenantName={tenantName}
        tenantSlug={tenantSlug}
        tenantLogoUrl={tenantLogoUrl}
      />
    </PanelShell>
  );
}
