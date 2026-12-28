"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Download,
  Gift,
  History,
  LogOut,
  QrCode,
  RefreshCw,
  Trash2,
  User as UserIcon,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { LoyaltyCard } from "@/components/loyalty/loyalty-card";
import { QrCodeDisplay } from "@/components/loyalty/qr-code-display";
import { InstallAppButton } from "@/components/pwa/pwa-manager";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { authClient } from "@/lib/auth-client";
import { formatDateTimeBR } from "@/lib/utils";

interface WalletData {
  cards: Array<{
    cardId: string;
    tenantName: string;
    tenantSlug: string;
    tenantLogoUrl: string | null;
    campaignName: string;
    rewardTitle: string;
    stampsRequired: number;
    stampsCount: number;
    cycleNumber: number;
    cardColor: string;
    stampColor: string;
    stampIcon: string;
    validUntil: string | null;
    status: string;
    customerName: string;
    customerPublicCode: string;
    qrToken: string;
  }>;
  rewards: Array<{
    id: string;
    tenantName: string;
    campaignName: string;
    title: string;
    redeemCode: string;
    status: string;
    unlockedAt: string;
    redeemedAt: string | null;
    qrToken: string | null;
  }>;
  history: Array<{
    id: string;
    tenantName: string;
    campaignName: string;
    note: string | null;
    source: string;
    reversedAt: string | null;
    reversalReason: string | null;
    createdAt: string;
  }>;
  profile: {
    name: string;
    email: string;
    lgpdAcceptedAt: string | null;
  } | null;
}

export default function CarteiraPage() {
  const router = useRouter();
  const [data, setData] = React.useState<WalletData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [tab, setTab] = React.useState("cards");
  const [qrModal, setQrModal] = React.useState<{ title: string; token: string; code: string } | null>(
    null,
  );
  const [joinCode, setJoinCode] = React.useState("");
  const [joining, setJoining] = React.useState(false);

  const loadWallet = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/wallet");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) throw new Error();
      const json = (await res.json()) as WalletData;
      setData(json);
    } catch {
      toast.error("Não foi possível carregar sua carteira.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  React.useEffect(() => {
    let active = true;
    fetch("/api/wallet")
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (!res.ok) throw new Error();
        const json = (await res.json()) as WalletData;
        if (active) setData(json);
      })
      .catch(() => {
        if (active) toast.error("Não foi possível carregar sua carteira.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleJoinCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoining(true);
    try {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinCode: joinCode.trim(), marketingConsent: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Código inválido.");
        return;
      }
      toast.success("Cartão adicionado!");
      setJoinCode("");
      await loadWallet();
    } finally {
      setJoining(false);
    }
  };

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/");
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Tem certeza? Seus dados pessoais serão anonimizados conforme a LGPD.",
    );
    if (!confirmed) return;
    const res = await fetch("/api/customer/delete", { method: "DELETE" });
    if (res.ok) {
      toast.success("Dados anonimizados.");
      await authClient.signOut();
      router.push("/");
    } else {
      toast.error("Erro ao excluir dados.");
    }
  };

  return (
    <div className="min-h-screen bg-background pb-16">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-2 px-4">
          <Link href="/">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="icon" onClick={loadWallet} aria-label="Atualizar carteira">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Sair">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Minha carteira</h1>
            <p className="text-sm text-muted-foreground">
              Todos os seus cartões de fidelidade e recompensas em um só lugar.
            </p>
          </div>
          <InstallAppButton />
        </div>

        <form onSubmit={handleJoinCode} className="flex gap-2">
          <Input
            placeholder="Código da campanha"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            aria-label="Código de adesão"
          />
          <Button type="submit" variant="accent" disabled={joining}>
            Entrar
          </Button>
        </form>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-4 sm:inline-flex">
            <TabsTrigger value="cards" className="flex-col gap-0.5 px-1.5 py-2 text-[11px] sm:flex-row sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm">
              <Wallet className="h-3.5 w-3.5 shrink-0" />
              Cartões
            </TabsTrigger>
            <TabsTrigger value="rewards" className="flex-col gap-0.5 px-1.5 py-2 text-[11px] sm:flex-row sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm">
              <Gift className="h-3.5 w-3.5 shrink-0" />
              Prêmios
            </TabsTrigger>
            <TabsTrigger value="history" className="flex-col gap-0.5 px-1.5 py-2 text-[11px] sm:flex-row sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm">
              <History className="h-3.5 w-3.5 shrink-0" />
              Histórico
            </TabsTrigger>
            <TabsTrigger value="profile" className="flex-col gap-0.5 px-1.5 py-2 text-[11px] sm:flex-row sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-sm">
              <UserIcon className="h-3.5 w-3.5 shrink-0" />
              Perfil
            </TabsTrigger>
          </TabsList>

          <TabsContent value="cards" className="space-y-5">
            {loading ? (
              <div className="h-56 animate-pulse rounded-2xl bg-surface-muted" />
            ) : !data?.cards.length ? (
              <Card>
                <CardContent className="space-y-3 py-10 text-center">
                  <p className="text-sm text-muted-foreground">
                    Você ainda não participa de nenhum cartão.
                  </p>
                  <Link
                    href="/c/jack-motos"
                    className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-sm font-medium text-accent-foreground"
                  >
                    Ver campanha piloto Jack Motos
                  </Link>
                </CardContent>
              </Card>
            ) : (
              data.cards.map((card) => (
                <LoyaltyCard
                  key={card.cardId}
                  tenantName={card.tenantName}
                  tenantSlug={card.tenantSlug}
                  tenantLogoUrl={card.tenantLogoUrl}
                  campaignName={card.campaignName}
                  rewardTitle={card.rewardTitle}
                  customerName={card.customerName}
                  stampsCount={card.stampsCount}
                  stampsRequired={card.stampsRequired}
                  cycleNumber={card.cycleNumber}
                  cardColor={card.cardColor}
                  stampColor={card.stampColor}
                  stampIcon={card.stampIcon}
                  validUntil={card.validUntil}
                  rewardAvailable={card.status === "completed"}
                  showShare
                  footerSlot={
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-white/70">
                        Código: {card.customerPublicCode}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQrModal({
                            title: card.tenantName,
                            token: card.qrToken,
                            code: card.customerPublicCode,
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/25"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Mostrar QR Code
                      </button>
                    </div>
                  }
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="rewards" className="space-y-3">
            {!data?.rewards.length ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  Nenhuma recompensa desbloqueada ainda. Continue acumulando selos!
                </CardContent>
              </Card>
            ) : (
              data.rewards.map((rew) => (
                <Card key={rew.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-foreground">{rew.title}</h3>
                        <Badge
                          variant={
                            rew.status === "available"
                              ? "success"
                              : rew.status === "redeemed"
                                ? "default"
                                : "destructive"
                          }
                        >
                          {rew.status === "available"
                            ? "Disponível"
                            : rew.status === "redeemed"
                              ? "Resgatada"
                              : rew.status === "expired" ? "Expirada" : "Cancelada"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {rew.tenantName} · {rew.campaignName}
                      </p>
                      <p className="font-mono text-xs text-foreground">Código: {rew.redeemCode}</p>
                    </div>
                    {rew.status === "available" && rew.qrToken && (
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() =>
                          setQrModal({
                            title: `Resgate — ${rew.title}`,
                            token: rew.qrToken!,
                            code: rew.redeemCode,
                          })
                        }
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        QR de resgate
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-2">
            {!data?.history.length ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  Nenhum selo registrado ainda.
                </CardContent>
              </Card>
            ) : (
              data.history.map((item) => (
                <Card key={item.id}>
                  <CardContent className="flex items-center justify-between gap-3 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.tenantName} · {item.campaignName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTimeBR(item.createdAt)} · {item.note || "Selo registrado"}
                      </p>
                      {item.reversedAt && (
                        <p className="mt-0.5 text-xs text-destructive">
                          Estornado: {item.reversalReason}
                        </p>
                      )}
                    </div>
                    <Badge variant={item.reversedAt ? "destructive" : "accent"}>
                      {item.reversedAt ? "Estornado" : "+1 selo"}
                    </Badge>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Seus dados e privacidade (LGPD)</CardTitle>
                <CardDescription>
                  Gerencie suas informações e exerça seus direitos de exportação ou exclusão.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {data?.profile && (
                  <div className="space-y-1 rounded-xl bg-surface-muted p-4 text-sm">
                    <p>
                      <strong>Nome:</strong> {data.profile.name}
                    </p>
                    <p>
                      <strong>E-mail:</strong> {data.profile.email}
                    </p>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <a
                    href="/api/customer/export"
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-muted"
                  >
                    <Download className="h-4 w-4" />
                    Exportar meus dados (JSON)
                  </a>
                  <Button variant="destructive" onClick={handleDeleteAccount}>
                    <Trash2 className="h-4 w-4" />
                    Excluir / anonimizar conta
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Dialog
        open={Boolean(qrModal)}
        onOpenChange={(open) => {
          if (!open) setQrModal(null);
        }}
        title={qrModal?.title || "QR Code"}
        description="Apresente ao atendente no balcão. Por segurança, este token expira em 5 minutos."
      >
        {qrModal && (
          <div className="flex flex-col items-center gap-4 py-2">
            <QrCodeDisplay value={qrModal.token} size={220} label="QR Code seguro" />
            <p className="rounded-lg bg-surface-muted px-3 py-1.5 font-mono text-xs text-foreground">
              {qrModal.code}
            </p>
            <Button variant="outline" size="sm" onClick={loadWallet}>
              <RefreshCw className="h-3.5 w-3.5" />
              Gerar novo token
            </Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}
