"use client";

import * as React from "react";
import { Gift, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PanelShell } from "@/components/loyalty/panel-shell";
import { QrScanner } from "@/components/loyalty/qr-scanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTimeBR } from "@/lib/utils";

interface LookupCustomer {
  id: string;
  publicCode: string;
  displayName: string;
  email: string;
  cards: Array<{
    cardId: string;
    campaignName: string;
    rewardTitle: string;
    stampsCount: number;
    stampsRequired: number;
    cycleNumber: number;
    status: string;
  }>;
  availableRewards: Array<{
    id: string;
    title: string;
    redeemCode: string;
    status: string;
  }>;
}

interface RecentStamp {
  id: string;
  customerName: string;
  campaignName: string;
  issuedByName: string;
  source: string;
  reversedAt: string | null;
  reversalReason: string | null;
  createdAt: string;
}

function makeKey(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function OperacaoPage() {
  const [customers, setCustomers] = React.useState<LookupCustomer[]>([]);
  const [lastQrToken, setLastQrToken] = React.useState<string | null>(null);
  const [foundReward, setFoundReward] = React.useState<{
    id: string;
    title: string;
    redeemCode: string;
    status: string;
    customerName: string;
    campaignName?: string;
    expired?: boolean;
  } | null>(null);
  const [redeemInput, setRedeemInput] = React.useState("");
  const [lookupBusy, setLookupBusy] = React.useState(false);
  const [recentStamps, setRecentStamps] = React.useState<RecentStamp[]>([]);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [reverseTarget, setReverseTarget] = React.useState<RecentStamp | null>(null);
  const [reverseReason, setReverseReason] = React.useState("");
  const [note, setNote] = React.useState("");

  const loadRecent = React.useCallback(async () => {
    const res = await fetch("/api/stamps");
    if (res.ok) {
      const json = (await res.json()) as { stamps: RecentStamp[] };
      setRecentStamps(json.stamps.slice(0, 12));
    }
  }, []);

  const search = React.useCallback(async (query: string) => {
    const isToken = query.startsWith("seloo.");
    const url = isToken
      ? "/api/customers"
      : `/api/customers?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, isToken ? { headers: { "x-seloo-qr": query }, cache: "no-store" } : undefined);
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Falha na consulta.");
      return;
    }
    if (json.kind === "reward") {
      setFoundReward(json.reward);
      setCustomers([]);
      setLastQrToken(isToken ? query : null);
      if (!json.reward) toast.error("Recompensa não encontrada.");
      return;
    }
    setFoundReward(null);
    setCustomers(json.customers || []);
    setLastQrToken(isToken ? query : null);
    if (!json.customers?.length) toast.info("Nenhum cliente encontrado.");
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/stamps"), fetch("/api/customers?q=")]).then(async ([sRes, cRes]) => {
      if (!active) return;
      if (sRes.ok) {
        const sJson = (await sRes.json()) as { stamps: RecentStamp[] };
        setRecentStamps(sJson.stamps.slice(0, 12));
      }
      if (cRes.ok) {
        const cJson = (await cRes.json()) as { customers?: LookupCustomer[] };
        setCustomers(cJson.customers || []);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const pendingStamps = React.useRef(new Map<string,string>());
  const handleIssueStamp = async (cardId: string) => {
    const key = pendingStamps.current.get(cardId) ?? makeKey("stamp");
    pendingStamps.current.set(cardId, key);
    setBusyId(cardId);
    try {
      const res = await fetch("/api/stamps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId,
          qrToken: lastQrToken ?? undefined,
          idempotencyKey: key,
          note: note.trim() || "Registro no balcão",
          source: lastQrToken ? "qr" : "manual",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status < 500) pendingStamps.current.delete(cardId);
        toast.error(json.error || "Erro ao registrar selo.");
        return;
      }
      setLastQrToken(null);
      pendingStamps.current.delete(cardId);
      setNote("");
      if (json.rewardUnlocked) {
        toast.success(`Meta atingida! Recompensa desbloqueada: ${json.rewardUnlocked.title}`);
      } else {
        toast.success("Selo registrado com sucesso!");
      }
      await Promise.all([loadRecent(), search("")]);
    } catch {
      toast.error("Falha de conexão. Confira o histórico antes de repetir a operação.");
    } finally {
      setBusyId(null);
    }
  };

  const handleLookupCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = redeemInput.trim().toUpperCase();
    if (!code) return;
    setLookupBusy(true);
    try {
      const res = await fetch("/api/rewards/lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({code}) });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Código inválido.");
        setFoundReward(null);
        return;
      }
      setFoundReward(json.reward);
      setLastQrToken(null);
      if (json.reward.status === "redeemed") {
        toast.warning("Este prêmio já foi utilizado.");
      } else if (json.reward.expired || json.reward.status === "expired") {
        toast.warning("Este código expirou.");
      } else {
        toast.success("Recompensa localizada! Confira os dados antes de confirmar.");
      }
    } finally {
      setLookupBusy(false);
    }
  };

  const handleRedeem = async (rewardId: string, useQr = false) => {
    setBusyId(rewardId);
    try {
      const res = await fetch("/api/rewards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rewardId,
          qrToken: useQr && lastQrToken ? lastQrToken : undefined,
          idempotencyKey: makeKey("redeem"),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Erro ao validar resgate.");
        return;
      }
      toast.success(
        json.nextCard
          ? `Recompensa validada! Novo ciclo (${json.nextCard.cycleNumber}) iniciado.`
          : "Recompensa validada com sucesso!",
      );
      setFoundReward(null);
      setLastQrToken(null);
      await search("");
    } finally {
      setBusyId(null);
    }
  };

  const handleReverse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reverseTarget) return;
    setBusyId(reverseTarget.id);
    try {
      const res = await fetch(`/api/stamps/${reverseTarget.id}/reverse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reverseReason }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível estornar.");
        return;
      }
      toast.success("Selo estornado e registrado na auditoria.");
      setReverseTarget(null);
      setReverseReason("");
      await Promise.all([loadRecent(), search("")]);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PanelShell
      title="Operação de balcão"
      subtitle="Leia o QR Code do cliente, registre selos ou valide recompensas."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Identificar cliente</CardTitle>
              <CardDescription>
                Use a câmera para ler o QR Code do cliente ou busque por nome, e-mail ou código.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <QrScanner onScan={search} />

              <form onSubmit={handleLookupCode} className="space-y-1.5 border-t border-border pt-4">
                <Label htmlFor="op-redeem-code">Resgatar por código</Label>
                <div className="flex flex-col gap-2 min-[390px]:flex-row">
                  <Input
                    id="op-redeem-code"
                    placeholder="Código da recompensa"
                    value={redeemInput}
                    onChange={(e) => setRedeemInput(e.target.value.toUpperCase())}
                    className="font-mono uppercase"
                  />
                  <Button type="submit" variant="outline" className="w-full min-[390px]:w-auto" disabled={lookupBusy}>
                    Consultar
                  </Button>
                </div>
              </form>

              <div className="space-y-1.5">
                <Label htmlFor="op-note">Observação opcional do selo</Label>
                <Input
                  id="op-note"
                  placeholder="Ex.: Troca de óleo 10W30"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {foundReward && (
            <Card className="border-accent">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-accent">
                  <Gift className="h-5 w-5" />
                  Recompensa identificada
                </CardTitle>
                <CardDescription>
                  Cliente: {foundReward.customerName} · Código {foundReward.redeemCode}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-foreground">{foundReward.title}</p>
                  {foundReward.campaignName && (
                    <p className="text-xs text-muted-foreground">{foundReward.campaignName}</p>
                  )}
                  <Badge
                    className="mt-1"
                    variant={
                      foundReward.status === "available"
                        ? "success"
                        : foundReward.status === "expired"
                          ? "destructive"
                          : "default"
                    }
                  >
                    {foundReward.status === "available"
                      ? "Disponível"
                      : foundReward.status === "redeemed"
                        ? "Já utilizado"
                        : foundReward.status === "expired"
                          ? "Expirado"
                          : foundReward.status}
                  </Badge>
                </div>
                {foundReward.status === "available" && (
                  <Button
                    variant="accent"
                    disabled={busyId === foundReward.id}
                    onClick={() => handleRedeem(foundReward.id, Boolean(lastQrToken))}
                  >
                    Confirmar resgate
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            {customers.map((c) => (
              <Card key={c.id}>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 wrap-anywhere">
                      <h3 className="text-sm font-semibold text-foreground">{c.displayName}</h3>
                      <p className="text-xs text-muted-foreground">
                        {c.email} · <span className="font-mono">{c.publicCode}</span>
                      </p>
                    </div>
                  </div>

                  {c.cards
                    .filter((card) => card.status === "active")
                    .map((card) => (
                      <div
                        key={card.cardId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-muted px-3.5 py-2.5"
                      >
                        <div className="min-w-0 wrap-anywhere">
                          <p className="text-xs font-medium text-foreground">
                            {card.campaignName} · Ciclo {card.cycleNumber}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {card.stampsCount}/{card.stampsRequired} selos
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="accent"
                          disabled={busyId === card.cardId}
                          onClick={() => handleIssueStamp(card.cardId)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Dar selo
                        </Button>
                      </div>
                    ))}

                  {c.availableRewards.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-success-soft px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-success">{r.title}</p>
                        <p className="font-mono text-[11px] text-success/80">{r.redeemCode}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="default"
                        disabled={busyId === r.id}
                        onClick={() => handleRedeem(r.id)}
                      >
                        <Gift className="h-3.5 w-3.5" />
                        Validar resgate
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Histórico recente</CardTitle>
              <CardDescription>
                Proprietários e gerentes podem estornar selos mediante justificativa.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {recentStamps.map((s) => (
                <div
                  key={s.id}
                  className="flex items-start justify-between gap-2 rounded-xl bg-surface-muted p-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="break-words font-medium text-foreground">{s.customerName}</p>
                    <p className="text-muted-foreground">
                      {s.campaignName} · {formatDateTimeBR(s.createdAt)}
                    </p>
                    {s.reversedAt && (
                      <p className="text-destructive">Estornado: {s.reversalReason}</p>
                    )}
                  </div>
                  {s.reversedAt ? (
                    <Badge variant="destructive">Estornado</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-10 shrink-0 px-3 text-xs text-muted-foreground hover:text-destructive"
                      onClick={() => setReverseTarget(s)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Estornar
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog
        open={Boolean(reverseTarget)}
        onOpenChange={(open) => {
          if (!open) setReverseTarget(null);
        }}
        title="Estornar selo"
        description="Esta ação será registrada permanentemente na auditoria do estabelecimento."
      >
        <form onSubmit={handleReverse} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rev-reason">Justificativa obrigatória</Label>
            <Input
              id="rev-reason"
              required
              minLength={5}
              placeholder="Ex.: Selo aplicado por engano no cliente errado"
              value={reverseReason}
              onChange={(e) => setReverseReason(e.target.value)}
            />
          </div>
          <Button type="submit" variant="destructive" className="w-full" disabled={Boolean(busyId)}>
            Confirmar estorno
          </Button>
        </form>
      </Dialog>
    </PanelShell>
  );
}
