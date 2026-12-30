"use client";

import * as React from "react";
import { Check, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { PanelShell } from "@/components/loyalty/panel-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBRL, formatDateBR } from "@/lib/utils";

interface BillingData {
  mode: "mercadopago_sandbox" | "sandbox_simulated";
  currentPlan: { id: string; name: string; maxCustomers: number | null; maxStaff: number | null; maxCampaigns: number | null };
  subscription: { status: string; billingCycle: string; currentPeriodEnd: string | null } | null;
  plans: Array<{
    id: string;
    name: string;
    description: string;
    priceMonthlyCents: number;
    priceYearlyCents: number;
    maxCustomers: number | null;
    maxStaff: number | null;
    maxCampaigns: number | null;
    allowCsvExport: boolean;
  }>;
  usage: { customers: number; staff: number; campaigns: number };
  payments: Array<{
    id: string;
    amountCents: number;
    status: string;
    description: string | null;
    createdAt: string;
  }>;
}

export default function AssinaturaPage() {
  const [data, setData] = React.useState<BillingData | null>(null);
  const [cycle, setCycle] = React.useState<"monthly" | "yearly">("monthly");
  const [busy, setBusy] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/billing");
    if (res.ok) setData((await res.json()) as BillingData);
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/billing").then(async (res) => {
      if (active && res.ok) setData((await res.json()) as BillingData);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectPlan = async (planId: string) => {
    setBusy(planId);
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, billingCycle: cycle }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível atualizar o plano.");
        return;
      }
      toast.success(json.pending ? "Aguardando confirmação no Sandbox." : "Plano atualizado em ambiente Sandbox (sem cobrança real).");
      if (json.initPoint) {
        window.open(json.initPoint, "_blank", "noopener,noreferrer");
      }
      await load();
    } finally {
      setBusy(null);
    }
  };

  const renderBar = (label: string, used: number, limit: number | null) => {
    const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 20;
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-medium tabular-nums">
            {used} / {limit ?? "Ilimitado"}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  };

  return (
    <PanelShell
      title="Assinatura e planos"
      subtitle="Ambiente de demonstração — nenhuma cobrança real é realizada."
      headerRight={
        <Badge variant="amber">
          {data?.mode === "mercadopago_sandbox" ? "Mercado Pago Teste" : "Modo Demonstração"}
        </Badge>
      }
    >
      {data && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-accent" />
                Consumo do plano {data.currentPlan.name}
              </CardTitle>
              <CardDescription>
                Status: {data.subscription?.status || "ativo"}
                {data.subscription?.currentPeriodEnd
                  ? ` · Renovação até ${formatDateBR(data.subscription.currentPeriodEnd)}`
                  : ""}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              {renderBar("Clientes", data.usage.customers, data.currentPlan.maxCustomers)}
              {renderBar("Equipe", data.usage.staff, data.currentPlan.maxStaff)}
              {renderBar("Campanhas ativas", data.usage.campaigns, data.currentPlan.maxCampaigns)}
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setCycle("monthly")}
              className={`min-h-10 cursor-pointer rounded-xl px-4 py-2 text-xs font-medium ${
                cycle === "monthly" ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted-foreground"
              }`}
            >
              Mensal
            </button>
            <button
              type="button"
              onClick={() => setCycle("yearly")}
              className={`min-h-10 cursor-pointer rounded-xl px-4 py-2 text-xs font-medium ${
                cycle === "yearly" ? "bg-primary text-primary-foreground" : "bg-surface-muted text-muted-foreground"
              }`}
            >
              Anual (economize ~17%)
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {data.plans.map((p) => {
              const isCurrent = p.id === data.currentPlan.id;
              const price = cycle === "yearly" ? p.priceYearlyCents : p.priceMonthlyCents;
              return (
                <Card key={p.id} className={isCurrent ? "border-accent" : ""}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>{p.name}</CardTitle>
                      {isCurrent && <Badge variant="accent">Atual</Badge>}
                    </div>
                    <CardDescription>{p.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-2xl font-semibold tabular-nums">
                      {price === 0 ? "Grátis" : formatBRL(price)}
                      {price > 0 && (
                        <span className="text-xs font-normal text-muted-foreground">
                          /{cycle === "yearly" ? "ano" : "mês"}
                        </span>
                      )}
                    </p>
                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        {p.maxCustomers ?? "Ilimitados"} clientes
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        {p.maxStaff ?? "Ilimitados"} funcionários
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        {p.maxCampaigns ?? "Ilimitadas"} campanhas
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        {p.allowCsvExport ? "Exportação CSV incluída" : "Relatórios básicos"}
                      </li>
                    </ul>
                    <Button
                      className="w-full"
                      variant={isCurrent ? "outline" : "accent"}
                      disabled={busy === p.id || isCurrent}
                      onClick={() => handleSelectPlan(p.id)}
                    >
                      {isCurrent ? "Plano atual" : "Selecionar (Sandbox)"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Histórico de pagamentos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.payments.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhum pagamento registrado ainda.</p>
              ) : (
                data.payments.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-muted px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-foreground">{pay.description}</p>
                      <p className="text-muted-foreground">{formatDateBR(pay.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{formatBRL(pay.amountCents)}</span>
                      <Badge variant={pay.status === "paid" ? "success" : "amber"}>{pay.status}</Badge>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PanelShell>
  );
}
