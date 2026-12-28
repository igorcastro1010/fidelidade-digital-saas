"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { AppShell, type NavItem } from "@/components/loyalty/app-shell";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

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

const MOBILE_NAV: NavItem[] = [
  PANEL_NAV[0],
  PANEL_NAV[1],
  PANEL_NAV[2],
  PANEL_NAV[3],
  PANEL_NAV[4],
];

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
  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/");
  };

  return (
    <AppShell
      title={title}
      subtitle={subtitle}
      navItems={PANEL_NAV}
      mobileItems={MOBILE_NAV}
      headerRight={headerRight}
      sidebarFooter={
        <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          Sair da conta
        </Button>
      }
    >
      {children}
    </AppShell>
  );
}
