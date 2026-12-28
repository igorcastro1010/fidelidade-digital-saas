"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Building2, Check, ChevronDown, LogOut, Plus } from "lucide-react";
import { toast } from "sonner";
import { AppShell, NavIcon, type NavItem } from "@/components/loyalty/app-shell";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cn, getInitials } from "@/lib/utils";

const PANEL_NAV: NavItem[] = [
  { href: "/painel", label: "Visão geral", shortLabel: "Início", icon: "dashboard" },
  { href: "/painel/operacao", label: "Balcão / QR", shortLabel: "Balcão", icon: "operation" },
  { href: "/painel/campanhas", label: "Campanhas", shortLabel: "Cartões", icon: "campaigns" },
  { href: "/painel/clientes", label: "Clientes", shortLabel: "Clientes", icon: "customers" },
  { href: "/painel/relatorios", label: "Relatórios", shortLabel: "Relat.", icon: "reports" },
  { href: "/painel/equipe", label: "Equipe", shortLabel: "Equipe", icon: "staff" },
  { href: "/painel/assinatura", label: "Assinatura", shortLabel: "Plano", icon: "billing" },
  { href: "/painel/configuracoes", label: "Configurações", shortLabel: "Config", icon: "settings" },
];

const MOBILE_PRIMARY_NAV: NavItem[] = [PANEL_NAV[0], PANEL_NAV[1], PANEL_NAV[2], PANEL_NAV[3]];

const MOBILE_MORE_NAV: NavItem[] = [PANEL_NAV[4], PANEL_NAV[5], PANEL_NAV[6], PANEL_NAV[7]];

interface TenantOption {
  tenantId: string;
  slug: string;
  name: string;
  segment: string;
  status: string;
  logoUrl?: string | null;
  primaryColor?: string;
  accentColor?: string;
  role: string;
}

function TenantBadge({ tenant }: { tenant: TenantOption }) {
  if (tenant.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={tenant.logoUrl}
        alt={tenant.name}
        className="h-8 w-8 shrink-0 rounded-lg object-cover"
      />
    );
  }
  return (
    <span
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
      style={{ backgroundColor: tenant.primaryColor || "#14161A" }}
    >
      {getInitials(tenant.name)}
    </span>
  );
}

export function PanelShell({
  title,
  subtitle,
  headerRight,
  children,
}: {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [tenants, setTenants] = React.useState<TenantOption[]>([]);
  const [currentId, setCurrentId] = React.useState<string | null>(null);
  const [switcherOpen, setSwitcherOpen] = React.useState(false);
  const [switching, setSwitching] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/tenants")
      .then(async (res) => {
        if (!active || !res.ok) return;
        const json = (await res.json()) as {
          tenants?: TenantOption[];
          current?: { id: string } | null;
        };
        if (active) {
          setTenants(json.tenants || []);
          setCurrentId(json.current?.id ?? json.tenants?.[0]?.tenantId ?? null);
        }
      })
      .catch(() => {
        // silencioso no shell
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const currentTenant = tenants.find((t) => t.tenantId === currentId) ?? tenants[0] ?? null;

  const handleSwitchTenant = async (tenantId: string, closeAfter?: () => void) => {
    if (tenantId === currentId) {
      setSwitcherOpen(false);
      closeAfter?.();
      return;
    }
    setSwitching(true);
    try {
      const res = await fetch("/api/tenants/current", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Sem permissão para acessar este estabelecimento.");
        return;
      }
      setCurrentId(tenantId);
      setSwitcherOpen(false);
      closeAfter?.();
      toast.success(`Alternado para ${json.name}`);
      // Recarrega a rota atual para revalidar todos os dados isolados do novo tenant
      window.location.reload();
    } finally {
      setSwitching(false);
    }
  };

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/");
  };

  const renderTenantSwitcher = (closeAfter?: () => void) => {
    if (!currentTenant) return null;
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setSwitcherOpen((v) => !v)}
          disabled={switching}
          aria-expanded={switcherOpen}
          aria-label="Trocar estabelecimento"
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-background px-2.5 py-2 text-left transition-colors hover:bg-surface-muted"
        >
          <TenantBadge tenant={currentTenant} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{currentTenant.name}</p>
            <p className="truncate text-[10px] text-muted-foreground">/c/{currentTenant.slug}</p>
          </div>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform",
              switcherOpen && "rotate-180",
            )}
          />
        </button>

        {switcherOpen && (
          <div className="mt-1.5 space-y-1 rounded-xl border border-border bg-surface p-1.5 shadow-sm">
            {tenants.map((t) => {
              const selected = t.tenantId === currentId;
              return (
                <button
                  key={t.tenantId}
                  type="button"
                  disabled={switching}
                  onClick={() => handleSwitchTenant(t.tenantId, closeAfter)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors",
                    selected ? "bg-accent-soft text-accent" : "hover:bg-surface-muted",
                  )}
                >
                  <TenantBadge tenant={t} />
                  <span className="min-w-0 flex-1 truncate font-medium">{t.name}</span>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
            <Link
              href="/onboarding"
              onClick={() => {
                setSwitcherOpen(false);
                closeAfter?.();
              }}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              Nova empresa
            </Link>
          </div>
        )}
      </div>
    );
  };

  return (
    <AppShell
      title={title}
      subtitle={subtitle}
      navItems={PANEL_NAV}
      mobileItems={MOBILE_PRIMARY_NAV}
      headerRight={headerRight}
      sidebarTop={renderTenantSwitcher()}
      sidebarFooter={
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Sair da conta
        </Button>
      }
      moreSheetContent={(close) => (
        <div className="space-y-4">
          {tenants.length > 0 && (
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                <Building2 className="h-3.5 w-3.5" />
                Estabelecimento
              </p>
              <div className="space-y-1.5">
                {tenants.map((t) => {
                  const selected = t.tenantId === currentId;
                  return (
                    <button
                      key={t.tenantId}
                      type="button"
                      disabled={switching}
                      onClick={() => handleSwitchTenant(t.tenantId, close)}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm transition-colors",
                        selected
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border bg-background hover:bg-surface-muted",
                      )}
                    >
                      <TenantBadge tenant={t} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{t.name}</p>
                        <p className="truncate text-[11px] opacity-75">/c/{t.slug}</p>
                      </div>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
                <Link
                  href="/onboarding"
                  onClick={close}
                  className="flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                >
                  <Plus className="h-4 w-4" />
                  Cadastrar outro estabelecimento
                </Link>
              </div>
            </div>
          )}

          <div className="space-y-1">
            {MOBILE_MORE_NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={close}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-surface-muted",
                  )}
                >
                  <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <Button
            variant="outline"
            className="w-full justify-start text-destructive hover:text-destructive"
            onClick={() => {
              close();
              handleLogout();
            }}
          >
            <LogOut className="h-4 w-4" />
            Sair da conta
          </Button>
        </div>
      )}
    >
      {children}
    </AppShell>
  );
}
