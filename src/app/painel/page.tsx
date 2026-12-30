"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Gift, QrCode, Sparkles, TrendingUp, Users } from "lucide-react";
import { PanelShell } from "@/components/loyalty/panel-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTimeBR } from "@/lib/utils";

interface TenantInfo {
  id: string;
  name: string;
  slug: string;
  status: string;
}

interface StampRow {
  id: string;
  customerName: string;
  campaignName: string;
  issuedByName: string;
  source: string;
  reversedAt: string | null;
  createdAt: string;
}

interface ReportKpis {
  totalCustomers: number;
  activeCustomers: number;
  stampsIssued: number;
  rewardsAvailable: number;
  rewardsRedeemed: number;
  retentionRatePct: number | null;
}

export default function PainelHomePage() {
  const router = useRouter();
  const [tenant, setTenant] = React.useState<TenantInfo | null>(null);
  const [kpis, setKpis] = React.useState<ReportKpis | null>(null);
  const [recentStamps, setRecentStamps] = React.useState<StampRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function load() {
      try {
        const tRes = await fetch("/api/tenants");
        if (tRes.status === 401) {
          router.push("/login");
          return;
        }
        const tJson = (await tRes.json()) as { current: TenantInfo | null; tenants: Array<{ tenantId: string; role: string }> };
        if (!tJson.current) {
          router.push("/onboarding");
          return;
        }
        const currentId = tJson.current.id;
        const role = tJson.tenants.find(t => t.tenantId === currentId)?.role;
        setTenant(tJson.current);

        const [sRes, rRes] = await Promise.all([
          fetch("/api/stamps"),
          role === "owner" || role === "manager" ? fetch("/api/reports?period=30d") : null,
        ]);
        if (sRes.ok) {
          const sJson = (await sRes.json()) as { stamps: StampRow[] };
          setRecentStamps(sJson.stamps.slice(0, 8));
        }
        if (rRes?.ok) {
          const rJson = (await rRes.json()) as { kpis: ReportKpis };
          setKpis(rJson.kpis);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  return (
    <PanelShell
      title={tenant?.name || "Painel"}
      subtitle={tenant ? `Página pública: /c/${tenant.slug}` : "Carregando estabelecimento..."}
      headerRight={
        tenant && (
          <Link
            href={`/c/${tenant.slug}`}
            className="hidden min-h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground hover:bg-surface-muted sm:inline-flex"
          >
            Ver página pública
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )
      }
    >
      {tenant?.status === "suspended" && (
        <div className="mb-5 rounded-2xl border border-destructive/30 bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
          Seu estabelecimento está suspenso temporariamente. Registro de selos e resgates estão
          bloqueados.
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface-muted" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="space-y-1 pt-5">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Users className="h-3.5 w-3.5" /> Total de clientes
                </span>
                <p className="text-2xl font-semibold tabular-nums">
                  {kpis ? kpis.totalCustomers : "—"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-1 pt-5">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5" /> Selos (30 dias)
                </span>
                <p className="text-2xl font-semibold tabular-nums">
                  {kpis ? kpis.stampsIssued : "—"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-1 pt-5">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Gift className="h-3.5 w-3.5" /> Prêmios disponíveis
                </span>
                <p className="text-2xl font-semibold tabular-nums">
                  {kpis ? kpis.rewardsAvailable : "—"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-1 pt-5">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <TrendingUp className="h-3.5 w-3.5" /> Retenção (30 dias)
                </span>
                <p className="text-2xl font-semibold tabular-nums">
                  {kpis?.retentionRatePct !== null && kpis?.retentionRatePct !== undefined
                    ? `${kpis.retentionRatePct}%`
                    : "—"}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              href="/painel/operacao"
              className="flex items-center justify-between rounded-2xl border border-border bg-primary p-5 text-primary-foreground transition-opacity hover:opacity-95"
            >
              <div className="space-y-1">
                <h2 className="text-base font-semibold">Operação de balcão</h2>
                <p className="text-xs opacity-80">
                  Leia o QR Code do cliente, registre selos ou valide recompensas.
                </p>
              </div>
              <QrCode className="h-8 w-8 shrink-0 opacity-90" />
            </Link>
            <Link
              href="/painel/campanhas"
              className="flex items-center justify-between rounded-2xl border border-border bg-surface p-5 text-foreground transition-colors hover:bg-surface-muted"
            >
              <div className="space-y-1">
                <h2 className="text-base font-semibold">Personalizar cartões</h2>
                <p className="text-xs text-muted-foreground">
                  Crie campanhas, defina regras, cores e imprima o QR de adesão.
                </p>
              </div>
              <Sparkles className="h-7 w-7 shrink-0 text-accent" />
            </Link>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Atividade recente</CardTitle>
              <CardDescription>Últimos selos registrados pela equipe.</CardDescription>
            </CardHeader>
            <CardContent>
              {recentStamps.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Nenhum selo registrado ainda.
                </p>
              ) : (
                <div className="space-y-2">
                  {recentStamps.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-medium text-foreground">
                          {s.customerName} — {s.campaignName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Por {s.issuedByName} · {formatDateTimeBR(s.createdAt)} · {s.source.toUpperCase()}
                        </p>
                      </div>
                      <Badge variant={s.reversedAt ? "destructive" : "accent"}>
                        {s.reversedAt ? "Estornado" : "+1 selo"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PanelShell>
  );
}
