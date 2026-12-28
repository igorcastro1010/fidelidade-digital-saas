"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gift, Loader2, LogIn, Plus, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { LoyaltyCard } from "@/components/loyalty/loyalty-card";
import { QrCodeDisplay } from "@/components/loyalty/qr-code-display";
import { STAMP_ICON_OPTIONS } from "@/components/loyalty/stamp-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PRESET_THEMES = [
  { label: "Jack Motos (Piloto)", bg: "#14161A", stamp: "#14B8A6", icon: "wrench" },
  { label: "Barbearia Clássica", bg: "#1C1917", stamp: "#D97706", icon: "scissors" },
  { label: "Cafeteria Artesanal", bg: "#2B1D14", stamp: "#F59E0B", icon: "coffee" },
  { label: "Pizzaria da Vila", bg: "#2A1215", stamp: "#EF4444", icon: "pizza" },
  { label: "Pet Shop Carinho", bg: "#0F292E", stamp: "#38BDF8", icon: "paw" },
];

const DEMO_ACCOUNTS = [
  {
    label: "Proprietário (Jack Motos)",
    desc: "Painel completo, campanhas, equipe, relatórios e assinatura.",
    email: "dono@jackmotos.demo",
    href: "/painel",
  },
  {
    label: "Atendente (Jack Motos)",
    desc: "Operação de balcão: leitura de QR Code, selos e resgates.",
    email: "atendente@jackmotos.demo",
    href: "/painel/operacao",
  },
  {
    label: "Cliente",
    desc: "Carteira digital mobile-first com QR Code pessoal e prêmios.",
    email: "cliente@seloo.demo",
    href: "/carteira",
  },
  {
    label: "Super Administrador",
    desc: "Gestão SaaS global: empresas, planos, MRR e auditoria.",
    email: "admin@seloo.demo",
    href: "/admin",
  },
];

export function DemoPlayground({ allowLogin = false }: { allowLogin?: boolean }) {
  const router = useRouter();
  const [signingEmail, setSigningEmail] = React.useState<string | null>(null);
  const [tenantName, setTenantName] = React.useState("Jack Motos");
  const [campaignName, setCampaignName] = React.useState("Fidelidade Jack Motos");
  const [rewardTitle, setRewardTitle] = React.useState("1 troca de óleo grátis");
  const [stampsRequired, setStampsRequired] = React.useState(10);
  const [stampsCount, setStampsCount] = React.useState(7);
  const [cycleNumber, setCycleNumber] = React.useState(1);
  const [cardColor, setCardColor] = React.useState("#14161A");
  const [stampColor, setStampColor] = React.useState("#14B8A6");
  const [stampIcon, setStampIcon] = React.useState("wrench");
  const [history, setHistory] = React.useState<string[]>([
    "Selo #7 registrado — Troca de óleo (demonstração)",
    "Selo #6 registrado — Troca de óleo (demonstração)",
  ]);

  const rewardAvailable = stampsCount >= stampsRequired;

  const addStamp = () => {
    if (rewardAvailable) {
      toast.info("Meta atingida! Valide o resgate para iniciar o próximo ciclo.");
      return;
    }
    const next = stampsCount + 1;
    setStampsCount(next);
    setHistory((prev) => [`Selo #${next} adicionado — Ciclo ${cycleNumber}`, ...prev.slice(0, 5)]);
    if (next >= stampsRequired) {
      toast.success("Parabéns! Recompensa desbloqueada no cartão.");
    } else {
      toast.success(`Selo ${next}/${stampsRequired} registrado!`);
    }
  };

  const redeemReward = () => {
    if (!rewardAvailable) return;
    setHistory((prev) => [
      `Recompensa resgatada (${rewardTitle}) — Ciclo ${cycleNumber} concluído`,
      ...prev.slice(0, 5),
    ]);
    setStampsCount(0);
    setCycleNumber((c) => c + 1);
    toast.success("Resgate validado! Novo ciclo iniciado automaticamente.");
  };

  const resetDemo = () => {
    setStampsCount(0);
    setCycleNumber(1);
    setHistory(["Simulação reiniciada"]);
  };

  const applyPreset = (preset: (typeof PRESET_THEMES)[number]) => {
    setCardColor(preset.bg);
    setStampColor(preset.stamp);
    setStampIcon(preset.icon);
  };

  const quickDemoLogin = async (email: string, href: string) => {
    setSigningEmail(email);
    try {
      const res = await authClient.signIn.email({
        email,
        password: process.env.NEXT_PUBLIC_DEMO_PASSWORD || "SelooDemo@2026",
      });
      if (res.error) {
        toast.error(
          res.error.message ||
            "Conta de demonstração indisponível. Execute pnpm db:seed no ambiente local.",
        );
        return;
      }
      toast.success(`Acessando perfil de demonstração (${email}).`);
      router.push(href);
      router.refresh();
    } catch {
      toast.error("Não foi possível autenticar agora.");
    } finally {
      setSigningEmail(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Prévia do cartão */}
      <div className="space-y-4 lg:col-span-7">
        <LoyaltyCard
          tenantName={tenantName}
          campaignName={campaignName}
          rewardTitle={rewardTitle}
          customerName="Cliente Demonstração"
          stampsCount={stampsCount}
          stampsRequired={stampsRequired}
          cycleNumber={cycleNumber}
          cardColor={cardColor}
          stampColor={stampColor}
          stampIcon={stampIcon}
          rewardAvailable={rewardAvailable}
          validUntil="2027-03-31T23:59:59.000Z"
        />

        <div className="flex flex-wrap gap-2">
          <Button variant="accent" onClick={addStamp} disabled={rewardAvailable}>
            <Plus className="h-4 w-4" />
            Simular selo
          </Button>
          <Button variant="default" onClick={redeemReward} disabled={!rewardAvailable}>
            <Gift className="h-4 w-4" />
            Validar resgate
          </Button>
          <Button variant="outline" onClick={resetDemo}>
            <RotateCcw className="h-4 w-4" />
            Zerar
          </Button>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Histórico da simulação</CardTitle>
            <CardDescription>
              Em produção, cada operação gera registro imutável com idempotência e auditoria.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {history.map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  className="flex items-center justify-between rounded-xl bg-surface-muted px-3 py-2 text-xs text-foreground"
                >
                  <span>{item}</span>
                  <Badge variant="outline">Demo</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Personalização em tempo real */}
      <div className="space-y-4 lg:col-span-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              Personalize o cartão
            </CardTitle>
            <CardDescription>
              Experimente cores, ícones e regras como um estabelecimento faria no painel.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {PRESET_THEMES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="cursor-pointer rounded-full border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-accent"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="demo-tenant">Nome do estabelecimento</Label>
              <Input
                id="demo-tenant"
                value={tenantName}
                onChange={(e) => setTenantName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="demo-campaign">Nome da campanha</Label>
              <Input
                id="demo-campaign"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="demo-reward">Recompensa</Label>
              <Input
                id="demo-reward"
                value={rewardTitle}
                onChange={(e) => setRewardTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="demo-required">Meta de selos</Label>
                <Input
                  id="demo-required"
                  type="number"
                  min={3}
                  max={20}
                  value={stampsRequired}
                  onChange={(e) => {
                    const n = Math.max(3, Math.min(20, Number(e.target.value) || 10));
                    setStampsRequired(n);
                    setStampsCount((prev) => Math.min(prev, n));
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="demo-icon">Ícone do selo</Label>
                <Select
                  id="demo-icon"
                  value={stampIcon}
                  onChange={(e) => setStampIcon(e.target.value)}
                >
                  {STAMP_ICON_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="demo-bg">Cor de fundo</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="demo-bg"
                    type="color"
                    value={cardColor}
                    onChange={(e) => setCardColor(e.target.value)}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
                  />
                  <span className="font-mono text-xs text-muted-foreground">{cardColor}</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="demo-stamp">Cor dos selos</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="demo-stamp"
                    type="color"
                    value={stampColor}
                    onChange={(e) => setStampColor(e.target.value)}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
                  />
                  <span className="font-mono text-xs text-muted-foreground">{stampColor}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col items-center gap-3 pt-6 text-center">
            <QrCodeDisplay
              value={`seloo-demo:${tenantName.toLowerCase().replace(/\s+/g, "-")}`}
              size={132}
              label="QR Code de demonstração"
            />
            <p className="text-xs text-muted-foreground">
              QR Code ilustrativo. Na versão autenticada, o token é assinado com HMAC-SHA256 e
              expira em 5 minutos.
            </p>
            <Link
              href="/cadastro"
              className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Criar minha conta real
            </Link>
          </CardContent>
        </Card>
      </div>
      </div>

      {allowLogin && <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Acessar contas fictícias de demonstração (Piloto Jack Motos)
          </CardTitle>
          <CardDescription>
            Dados 100% fictícios para explorar todos os perfis autenticados com banco local.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_ACCOUNTS.map((acc) => (
            <div
              key={acc.email}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-muted p-4"
            >
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">{acc.label}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{acc.desc}</p>
                <p className="pt-1 font-mono text-[11px] text-muted-foreground">{acc.email}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={Boolean(signingEmail)}
                onClick={() => quickDemoLogin(acc.email, acc.href)}
              >
                {signingEmail === acc.email ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogIn className="h-3.5 w-3.5" />
                )}
                Entrar neste perfil
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>}
    </div>
  );
}
