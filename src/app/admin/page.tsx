"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, LogOut, Pencil, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { authClient } from "@/lib/auth-client";
import { formatBRL, formatDateBR, formatDateTimeBR } from "@/lib/utils";

interface PlanRow {
  id: string;
  name: string;
  description: string;
  priceMonthlyCents: number;
  priceYearlyCents: number;
  maxCustomers: number | null;
  maxStaff: number | null;
  maxCampaigns: number | null;
  allowAdvancedReports: boolean;
  allowCsvExport: boolean;
  trialDays: number;
  active: boolean;
}

interface AdminData {
  metrics: {
    totalTenants: number;
    activeTenants: number;
    suspendedTenants: number;
    totalCustomers: number;
    totalStamps: number;
    mrrCents: number;
    paidSubscriptions: number;
  };
  tenants: Array<{
    id: string;
    name: string;
    slug: string;
    segment: string;
    status: string;
    planName: string;
  }>;
  plans: PlanRow[];
  subscriptions: Array<{
    id: string;
    tenantName: string;
    planName: string;
    billingCycle: string;
    status: string;
    provider: string;
    priceMonthlyCents: number;
    priceYearlyCents: number;
    currentPeriodEnd: string | null;
  }>;
  payments: Array<{
    id: string;
    tenantName: string;
    amountCents: number;
    status: string;
    provider: string;
    description: string | null;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    actorName: string | null;
    entityType: string;
    createdAt: string;
  }>;
}

export default function AdminPage() {
  const router = useRouter();
  const [data, setData] = React.useState<AdminData | null>(null);
  const [tab, setTab] = React.useState("overview");
  const [forbidden, setForbidden] = React.useState(false);

  const [editingPlan, setEditingPlan] = React.useState<PlanRow | null>(null);
  const [planName, setPlanName] = React.useState("");
  const [planMonthly, setPlanMonthly] = React.useState("0");
  const [planYearly, setPlanYearly] = React.useState("0");
  const [planMaxCust, setPlanMaxCust] = React.useState("");
  const [planMaxStaff, setPlanMaxStaff] = React.useState("");
  const [planMaxCamp, setPlanMaxCamp] = React.useState("");
  const [planAdvReports, setPlanAdvReports] = React.useState(false);
  const [planCsv, setPlanCsv] = React.useState(false);
  const [planActive, setPlanActive] = React.useState(true);
  const [savingPlan, setSavingPlan] = React.useState(false);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/admin");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    if (res.status === 403) {
      setForbidden(true);
      return;
    }
    if (res.ok) setData((await res.json()) as AdminData);
  }, [router]);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin").then(async (res) => {
      if (!active) return;
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (res.ok) setData((await res.json()) as AdminData);
    });
    return () => {
      active = false;
    };
  }, [router]);

  const toggleStatus = async (tenantId: string, nextStatus: "active" | "suspended") => {
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "tenant",
        id: tenantId,
        status: nextStatus,
        reason: nextStatus === "suspended" ? "Bloqueio administrativo" : undefined,
      }),
    });
    if (res.ok) {
      toast.success(nextStatus === "suspended" ? "Empresa suspensa." : "Empresa reativada.");
      await load();
    } else {
      toast.error("Falha ao alterar status.");
    }
  };

  const openEditPlan = (p: PlanRow) => {
    setEditingPlan(p);
    setPlanName(p.name);
    setPlanMonthly((p.priceMonthlyCents / 100).toFixed(2));
    setPlanYearly((p.priceYearlyCents / 100).toFixed(2));
    setPlanMaxCust(p.maxCustomers === null ? "" : String(p.maxCustomers));
    setPlanMaxStaff(p.maxStaff === null ? "" : String(p.maxStaff));
    setPlanMaxCamp(p.maxCampaigns === null ? "" : String(p.maxCampaigns));
    setPlanAdvReports(p.allowAdvancedReports);
    setPlanCsv(p.allowCsvExport);
    setPlanActive(p.active);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    setSavingPlan(true);
    try {
      const monthlyCents = Math.round(Number(planMonthly.replace(",", ".")) * 100);
      const yearlyCents = Math.round(Number(planYearly.replace(",", ".")) * 100);
      if (Number.isNaN(monthlyCents) || Number.isNaN(yearlyCents) || monthlyCents < 0 || yearlyCents < 0) {
        toast.error("Informe preços válidos.");
        return;
      }
      const res = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "plan",
          id: editingPlan.id,
          plan: {
            name: planName,
            priceMonthlyCents: monthlyCents,
            priceYearlyCents: yearlyCents,
            maxCustomers: planMaxCust.trim() === "" ? null : Number(planMaxCust),
            maxStaff: planMaxStaff.trim() === "" ? null : Number(planMaxStaff),
            maxCampaigns: planMaxCamp.trim() === "" ? null : Number(planMaxCamp),
            allowAdvancedReports: planAdvReports,
            allowCsvExport: planCsv,
            active: planActive,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível atualizar o plano.");
        return;
      }
      toast.success("Plano atualizado! Assinaturas existentes preservadas.");
      setEditingPlan(null);
      await load();
    } finally {
      setSavingPlan(false);
    }
  };

  if (forbidden) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-center">
        <ShieldCheck className="h-10 w-10 text-destructive" />
        <h1 className="text-xl font-semibold">Acesso restrito</h1>
        <p className="text-sm text-muted-foreground">
          Esta área é exclusiva para o Super Administrador da plataforma.
        </p>
        <Link href="/" className="text-sm font-medium text-accent hover:underline">
          Voltar ao início
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/">
              <BrandMark />
            </Link>
            <Badge variant="default">Super Admin</Badge>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Sair"
              onClick={async () => {
                await authClient.signOut();
                router.push("/");
              }}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Administração da plataforma
          </h1>
          <p className="text-sm text-muted-foreground">
            Gerencie estabelecimentos, planos, assinaturas e registros de auditoria.
          </p>
        </div>
        {!data ? (
          <div className="h-48 animate-pulse rounded-2xl bg-surface-muted" />
        ) : (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 sm:w-full [&>button]:h-full [&>button]:min-h-11 [&>button]:px-1 [&>button]:whitespace-normal [&>button]:wrap-anywhere">
              <TabsTrigger value="overview">Visão geral</TabsTrigger>
              <TabsTrigger value="tenants">Estabelecimentos</TabsTrigger>
              <TabsTrigger value="plans">Planos</TabsTrigger>
              <TabsTrigger value="subscriptions">Assinaturas</TabsTrigger>
              <TabsTrigger value="payments">Pagamentos</TabsTrigger>
              <TabsTrigger value="audit">Auditoria</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: "Empresas ativas", value: data.metrics.activeTenants },
                { label: "Empresas suspensas", value: data.metrics.suspendedTenants },
                { label: "Clientes cadastrados", value: data.metrics.totalCustomers },
                { label: "Selos registrados", value: data.metrics.totalStamps },
                { label: "MRR (assinaturas pagas ativas)", value: formatBRL(data.metrics.mrrCents) },
                { label: "Assinaturas pagas", value: data.metrics.paidSubscriptions },
              ].map((m) => (
                <Card key={m.label}>
                  <CardContent className="pt-5">
                    <p className="text-xs text-muted-foreground">{m.label}</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">{m.value}</p>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="tenants" className="space-y-3">
              {data.tenants.map((t) => (
                <Card key={t.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
                    <div>
                      <p className="font-semibold text-foreground">{t.name}</p>
                      <p className="text-xs text-muted-foreground">
                        /c/{t.slug} · {t.segment} · Plano {t.planName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={t.status === "active" ? "success" : "destructive"}>
                        {t.status === "active" ? "Ativa" : "Suspensa"}
                      </Badge>
                      <Button
                        size="sm"
                        variant={t.status === "active" ? "destructive" : "accent"}
                        onClick={() =>
                          toggleStatus(t.id, t.status === "active" ? "suspended" : "active")
                        }
                      >
                        {t.status === "active" ? (
                          <>
                            <Ban className="h-3.5 w-3.5" /> Suspender
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Reativar
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="plans" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.plans.map((p) => (
                <Card key={p.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle>{p.name}</CardTitle>
                      <Badge variant={p.active ? "success" : "amber"}>
                        {p.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                    <CardDescription>
                      {formatBRL(p.priceMonthlyCents)}/mês · {formatBRL(p.priceYearlyCents)}/ano
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs text-muted-foreground">
                    <div className="space-y-1">
                      <p>Clientes: {p.maxCustomers ?? "Ilimitado"}</p>
                      <p>Equipe: {p.maxStaff ?? "Ilimitado"}</p>
                      <p>Campanhas: {p.maxCampaigns ?? "Ilimitado"}</p>
                      <p>Relatórios avançados: {p.allowAdvancedReports ? "Sim" : "Não"}</p>
                      <p>Exportação CSV: {p.allowCsvExport ? "Sim" : "Não"}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => openEditPlan(p)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar plano
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="subscriptions" className="space-y-3">
              {data.subscriptions.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    Nenhuma assinatura registrada ainda.
                  </CardContent>
                </Card>
              ) : (
                data.subscriptions.map((s) => (
                  <Card key={s.id}>
                    <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5 text-sm">
                      <div>
                        <p className="font-semibold text-foreground">{s.tenantName}</p>
                        <p className="text-xs text-muted-foreground">
                          Plano {s.planName} · {s.billingCycle === "yearly" ? "Anual" : "Mensal"} ·{" "}
                          {s.provider}
                          {s.currentPeriodEnd ? ` · Até ${formatDateBR(s.currentPeriodEnd)}` : ""}
                        </p>
                      </div>
                      <Badge
                        variant={
                          s.status === "active"
                            ? "success"
                            : s.status === "trialing"
                              ? "accent"
                              : s.status === "past_due"
                                ? "destructive"
                                : "default"
                        }
                      >
                        {s.status}
                      </Badge>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="payments" className="space-y-3">
              {data.payments.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    Nenhum pagamento registrado ainda (ambiente Sandbox).
                  </CardContent>
                </Card>
              ) : (
                data.payments.map((pay) => (
                  <Card key={pay.id}>
                    <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5 text-xs">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{pay.tenantName}</p>
                        <p className="text-muted-foreground">
                          {pay.description || "Assinatura"} · {pay.provider} ·{" "}
                          {formatDateTimeBR(pay.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold tabular-nums">
                          {formatBRL(pay.amountCents)}
                        </span>
                        <Badge variant={pay.status === "paid" ? "success" : "amber"}>
                          {pay.status}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="audit" className="space-y-2">
              {data.auditLogs.map((l) => (
                <Card key={l.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                    <span className="font-mono font-medium">{l.action}</span>
                    <span className="text-muted-foreground">
                      {l.actorName || "Sistema"} · {formatDateTimeBR(l.createdAt)}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          </Tabs>
        )}
      </main>

      <Dialog
        open={Boolean(editingPlan)}
        onOpenChange={(open) => {
          if (!open) setEditingPlan(null);
        }}
        title={editingPlan ? `Editar plano — ${editingPlan.name}` : "Editar plano"}
        description="Alterações não aplicam cobranças retroativas em contratos existentes."
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ep-name">Nome do plano</Label>
            <Input
              id="ep-name"
              required
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ep-monthly">Preço mensal (R$)</Label>
              <Input
                id="ep-monthly"
                required
                value={planMonthly}
                onChange={(e) => setPlanMonthly(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-yearly">Preço anual (R$)</Label>
              <Input
                id="ep-yearly"
                required
                value={planYearly}
                onChange={(e) => setPlanYearly(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ep-cust">Clientes (vazio=∞)</Label>
              <Input
                id="ep-cust"
                type="number"
                min={1}
                value={planMaxCust}
                onChange={(e) => setPlanMaxCust(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-staff">Equipe (vazio=∞)</Label>
              <Input
                id="ep-staff"
                type="number"
                min={1}
                value={planMaxStaff}
                onChange={(e) => setPlanMaxStaff(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-camp">Campanhas (vazio=∞)</Label>
              <Input
                id="ep-camp"
                type="number"
                min={1}
                value={planMaxCamp}
                onChange={(e) => setPlanMaxCamp(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl bg-surface-muted p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <Label htmlFor="ep-adv">Relatórios avançados</Label>
              <Switch
                id="ep-adv"
                checked={planAdvReports}
                onCheckedChange={setPlanAdvReports}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ep-csv">Exportação CSV</Label>
              <Switch id="ep-csv" checked={planCsv} onCheckedChange={setPlanCsv} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ep-active">Plano ativo para contratação</Label>
              <Switch id="ep-active" checked={planActive} onCheckedChange={setPlanActive} />
            </div>
          </div>

          <Button type="submit" variant="accent" className="w-full" disabled={savingPlan}>
            Salvar alterações do plano
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
