"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  BarChart3,
  CreditCard,
  LayoutDashboard,
  MoreHorizontal,
  QrCode,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
  shortLabel?: string;
  icon:
    | "dashboard"
    | "operation"
    | "campaigns"
    | "customers"
    | "staff"
    | "reports"
    | "billing"
    | "settings"
    | "wallet"
    | "admin";
}

export function NavIcon({ name, className }: { name: NavItem["icon"]; className?: string }) {
  switch (name) {
    case "dashboard":
      return <LayoutDashboard className={className} />;
    case "operation":
      return <QrCode className={className} />;
    case "campaigns":
      return <Sparkles className={className} />;
    case "customers":
      return <Users className={className} />;
    case "staff":
      return <ShieldCheck className={className} />;
    case "reports":
      return <BarChart3 className={className} />;
    case "billing":
      return <CreditCard className={className} />;
    case "settings":
      return <Settings className={className} />;
    case "wallet":
      return <Wallet className={className} />;
    case "admin":
      return <ShieldCheck className={className} />;
  }
}

export function AppShell({
  title,
  subtitle,
  navItems,
  mobileItems,
  headerRight,
  sidebarTop,
  sidebarFooter,
  moreSheetContent,
  children,
}: {
  title: string;
  subtitle?: string;
  navItems: NavItem[];
  mobileItems?: NavItem[];
  headerRight?: React.ReactNode;
  sidebarTop?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  moreSheetContent?: (close: () => void) => React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const bottomNav = (mobileItems ?? navItems).slice(0, moreSheetContent ? 4 : 5);

  const isActive = (href: string) => {
    if (href === "/painel" || href === "/carteira" || href === "/admin") {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  React.useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link href="/" className="focus-visible:rounded-lg">
            <BrandMark />
          </Link>
          <ThemeToggle />
        </div>
        {sidebarTop && <div className="border-b border-border p-3">{sidebarTop}</div>}
        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Menu principal">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground",
                )}
              >
                <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        {sidebarFooter && <div className="border-t border-border p-3">{sidebarFooter}</div>}
      </aside>

      {/* Conteúdo principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-2 py-2 border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="shrink-0 lg:hidden">
              <BrandMark showText={false} />
            </Link>
            <div className="min-w-0">
              <h1 className="wrap-anywhere text-base font-semibold tracking-tight text-foreground sm:text-lg">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden truncate text-xs text-muted-foreground sm:block">{subtitle}</p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {headerRight}
            <span className="lg:hidden">
              <ThemeToggle />
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>

      {/* Bottom nav mobile */}
      {bottomNav.length > 0 && (
        <nav
          aria-label="Navegação inferior"
          className="pb-safe fixed right-0 bottom-0 left-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md lg:hidden"
        >
          <div
            className="mx-auto grid max-w-lg"
            style={{
              gridTemplateColumns: `repeat(${bottomNav.length + (moreSheetContent ? 1 : 0)}, minmax(0, 1fr))`,
            }}
          >
            {bottomNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 px-1 py-2.5 text-[11px] font-medium transition-colors",
                    active ? "text-accent" : "text-muted-foreground",
                  )}
                >
                  <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.shortLabel ?? item.label}</span>
                </Link>
              );
            })}
            {moreSheetContent && (
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={moreOpen}
                aria-label="Abrir mais opções"
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-1 px-1 py-2.5 text-[11px] font-medium transition-colors",
                  moreOpen ? "text-accent" : "text-muted-foreground",
                )}
              >
                <MoreHorizontal className="h-4 w-4 shrink-0" />
                <span>Mais</span>
              </button>
            )}
          </div>
        </nav>
      )}

      {/* Bottom sheet "Mais" no mobile */}
      <AnimatePresence>
        {moreOpen && moreSheetContent && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mais opções do painel"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setMoreOpen(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 400, damping: 36 }}
              className="pb-safe relative z-10 max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-border bg-surface p-5 shadow-2xl"
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-strong" />
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">Mais opções</h2>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Fechar menu"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {moreSheetContent(() => setMoreOpen(false))}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
