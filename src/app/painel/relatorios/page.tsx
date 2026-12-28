"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { PanelShell } from "@/components/loyalty/panel-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";

interface AnalyticsData {
  period: string;
  kpis: {
    totalCustomers: number;
    newCustomers: number;
    activeCustomers: number;
    inactiveCustomers: number;
    stampsIssued: number;
    rewardsAvailable: number;
    rewardsRedeemed: number;
    returnFrequency: number | null;
    retentionRatePct: number | null;
  };
  topCampaigns: Array<{ id: string; name: string; total: number }>;
  topCustomers: Array<{ id: string; name: string; total: number }>;
  staffPerformance: Array<{ id: string; name: string; total: number }>;
  monthlyEvolution: Array<{ month: string; total: number }>;
}

export default function RelatoriosPage() {
  const [period, setPeriod] = React.useState("30d");
  const [data, setData] = React.useState<AnalyticsData | null>(null);

  React.useEffect(() => {
    fetch(`/api/reports?period=${period}`)
      .then(async (res) => {
        if (!res.ok) {
          const j = await res.json();
          toast.error(j.error || "Não foi possível carregar relatórios.");
          return;
        }
        setData((await res.json()) as AnalyticsData);
      })
      .catch(() => toast.error("Erro ao consultar relatórios."));
  }, [period]);

  const maxMonthly = Math.max(1, ...(data?.monthlyEvolution.map((m) => m.total) ?? [1]));

  return (
    <PanelShell
      title="Relatórios e métricas"
      subtitle="Indicadores calculados com dados reais e fórmulas transparentes."
      headerRight={
        <div className="flex items-center gap-2">
          <Select
            aria-label="Filtrar período"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="h-9 w-36 text-xs"
          >
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="90d">Últimos 90 dias</option>
            <option value="365d">Último ano</option>
            <option value="all">Todo período</option>
          </Select>
          <a
            href={`/api/reports/export?period=${period}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </a>
        </div>
      }
    >
      {!data ? (
        <div className="h-48 animate-pulse rounded-2xl bg-surface-muted" />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total de clientes", value: data.kpis.totalCustomers },
              { label: "Novos no período", value: data.kpis.newCustomers },
              { label: "Clientes ativos", value: data.kpis.activeCustomers },
              { label: "Clientes inativos", value: data.kpis.inactiveCustomers },
              { label: "Selos distribuídos", value: data.kpis.stampsIssued },
              { label: "Prêmios disponíveis", value: data.kpis.rewardsAvailable },
              { label: "Prêmios resgatados", value: data.kpis.rewardsRedeemed },
              {
                label: "Frequência de retorno",
                value: data.kpis.returnFrequency !== null ? `${data.kpis.returnFrequency}x` : "—",
              },
            ].map((item) => (
              <Card key={item.label}>
                <CardContent className="pt-5">
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">
                    {item.value}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Evolução mensal de selos</CardTitle>
              <CardDescription>
                Taxa de retenção no período:{" "}
                <strong>
                  {data.kpis.retentionRatePct !== null ? `${data.kpis.retentionRatePct}%` : "Sem base suficiente"}
                </strong>{" "}
                (clientes com 2+ selos ÷ clientes ativos)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.monthlyEvolution.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Sem dados suficientes no período selecionado.
                </p>
              ) : (
                <div className="flex h-44 items-end gap-4 overflow-x-auto pt-4">
                  {data.monthlyEvolution.map((m) => {
                    const heightPct = Math.max(8, Math.round((m.total / maxMonthly) * 100));
                    return (
                      <div key={m.month} className="flex w-20 max-w-28 min-w-[56px] flex-1 flex-col items-center gap-1.5">
                        <span className="text-xs font-medium text-foreground tabular-nums">
                          {m.total}
                        </span>
                        <div className="flex h-28 w-full items-end rounded-lg bg-surface-muted p-1">
                          <div
                            className="w-full rounded-md bg-accent transition-all"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-muted-foreground">{m.month}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Campanhas mais usadas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {data.topCampaigns.map((c) => (
                  <div key={c.id} className="flex justify-between gap-2">
                    <span className="truncate text-muted-foreground">{c.name}</span>
                    <span className="font-semibold tabular-nums">{c.total}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Clientes mais frequentes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {data.topCustomers.map((c) => (
                  <div key={c.id} className="flex justify-between gap-2">
                    <span className="truncate text-muted-foreground">{c.name}</span>
                    <span className="font-semibold tabular-nums">{c.total}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Desempenho por funcionário</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {data.staffPerformance.map((s) => (
                  <div key={s.id} className="flex justify-between gap-2">
                    <span className="truncate text-muted-foreground">{s.name}</span>
                    <span className="font-semibold tabular-nums">{s.total}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </PanelShell>
  );
}
