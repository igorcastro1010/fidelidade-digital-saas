"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, LogOut, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { authClient } from "@/lib/auth-client";
import { formatBRL, formatDateTimeBR } from "@/lib/utils";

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
  plans: Array<{
    id: string;
    name: string;
    priceMonthlyCents: number;
    priceYearlyCents: number;
    maxCustomers: number | null;
    maxStaff: number | null;
    maxCampaigns: number | null;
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
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-3">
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
        {!data ? (
          <div className="h-48 animate-pulse rounded-2xl bg-surface-muted" />
        ) : (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="overview">Visão geral</TabsTrigger>
              <TabsTrigger value="tenants">Empresas</TabsTrigger>
              <TabsTrigger value="plans">Planos</TabsTrigger>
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
                    <CardTitle>{p.name}</CardTitle>
                    <CardDescription>{formatBRL(p.priceMonthlyCents)}/mês</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-1 text-xs text-muted-foreground">
                    <p>Clientes: {p.maxCustomers ?? "Ilimitado"}</p>
                    <p>Equipe: {p.maxStaff ?? "Ilimitado"}</p>
                    <p>Campanhas: {p.maxCampaigns ?? "Ilimitado"}</p>
                  </CardContent>
                </Card>
              ))}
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
    </div>
  );
}
