import { localDemo } from "@/lib/demo";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { DemoPlayground } from "@/components/loyalty/demo-playground";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export const dynamic = "force-dynamic";

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/">
              <BrandMark />
            </Link>
            <Badge variant="accent">Protótipo interativo</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-surface-muted hover:text-foreground sm:inline-flex"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Simulador de cartão fidelidade
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Teste a experiência de selos animados, desbloqueio de recompensa e reinício de ciclo
            usando dados fictícios do piloto Jack Motos.
          </p>
        </div>

        <DemoPlayground allowLogin={localDemo()} />
      </main>
    </div>
  );
}
