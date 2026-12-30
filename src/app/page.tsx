import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { LoyaltyCard } from "@/components/loyalty/loyalty-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { formatBRL } from "@/lib/utils";

const HIGHLIGHTS = [
  {
    icon: QrCode,
    title: "QR Code antifraude",
    description:
      "Tokens temporários assinados com validade curta, idempotência e proteção contra selos duplicados.",
  },
  {
    icon: ShieldCheck,
    title: "Multiempresa isolado",
    description:
      "Cada estabelecimento opera com dados, equipe, clientes e identidade visual totalmente isolados.",
  },
  {
    icon: BarChart3,
    title: "Métricas transparentes",
    description:
      "Acompanhe retorno, retenção, selos e recompensas com fórmulas claras e exportação CSV.",
  },
  {
    icon: Smartphone,
    title: "PWA sem baixar app",
    description:
      "Seus clientes abrem a carteira pelo celular e instalam na tela inicial em segundos.",
  },
];

const SEGMENTS = [
  "Oficinas",
  "Barbearias",
  "Restaurantes",
  "Cafeterias",
  "Pizzarias",
  "Lava-jatos",
  "Salões de beleza",
  "Pet shops",
  "Lojas locais",
];

const PUBLIC_PLANS = [
  {
    name: "Gratuito",
    priceCents: 0,
    desc: "Para validar o cartão digital no balcão.",
    items: ["Até 50 clientes", "1 campanha ativa", "1 funcionário"],
  },
  {
    name: "Essencial",
    priceCents: 3900,
    desc: "Para negócios em crescimento constante.",
    items: ["Até 500 clientes", "3 campanhas ativas", "3 funcionários"],
  },
  {
    name: "Profissional",
    priceCents: 7900,
    desc: "Relatórios completos e exportação CSV.",
    items: ["Até 2.000 clientes", "10 campanhas ativas", "10 funcionários", "Exportação CSV"],
    featured: true,
  },
  {
    name: "Premium",
    priceCents: 14900,
    desc: "Escala total sem limites operacionais.",
    items: ["Clientes ilimitados", "Campanhas ilimitadas", "Equipe ilimitada", "Todos os recursos"],
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6">
          <Link href="/" className="shrink-0">
            <BrandMark />
          </Link>
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            <a
              href="#planos"
              className="hidden min-h-10 items-center rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground md:inline-flex"
            >
              Planos
            </a>
            <Link
              href="/demo"
              className="hidden min-h-10 items-center rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground sm:inline-flex"
            >
              Simulador
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-10 min-w-11 items-center justify-center rounded-xl px-2.5 py-2 text-xs font-medium text-foreground hover:bg-surface-muted sm:px-3 sm:text-sm"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="inline-flex min-h-10 min-w-11 items-center justify-center rounded-xl bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:opacity-90 sm:px-3.5 sm:text-sm"
            >
              Começar
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-20">
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-6">
            <Badge variant="accent">
              <Sparkles className="h-3 w-3" />
              Teste • Use dados fictícios
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
              Fidelidade digital que faz o cliente voltar.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
              Substitua cartões de papel por uma carteira digital com sua marca, QR Code seguro no
              balcão, controle de equipe e relatórios reais de retenção — sem aplicativo pesado.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/cadastro"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Criar conta grátis
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-5 text-sm font-medium text-foreground hover:bg-surface-muted"
              >
                Testar simulador
              </Link>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {SEGMENTS.map((seg) => (
                <span
                  key={seg}
                  className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
                >
                  {seg}
                </span>
              ))}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <LoyaltyCard
              tenantName="Jack Motos"
              campaignName="Fidelidade Jack Motos"
              rewardTitle="1 troca de óleo grátis"
              customerName="Exemplo ilustrativo"
              stampsCount={7}
              stampsRequired={10}
              cycleNumber={1}
              cardColor="#14161A"
              stampColor="#14B8A6"
              stampIcon="wrench"
            />
          </div>
        </section>

        <section className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <CardContent className="space-y-3 pt-6">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="text-sm font-semibold text-foreground">{item.title}</h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </section>

        <section id="planos" className="mt-24 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Planos simples em reais
            </h2>
            <p className="text-sm text-muted-foreground">
              Valores ilustrativos para testes. Nenhuma cobrança ou contratação está ativa.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {PUBLIC_PLANS.map((plan) => (
              <Card key={plan.name} className={plan.featured ? "border-accent" : ""}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{plan.name}</CardTitle>
                    {plan.featured && <Badge variant="accent">Popular</Badge>}
                  </div>
                  <CardDescription>{plan.desc}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-2xl font-semibold tabular-nums">
                    {plan.priceCents === 0 ? "Grátis" : formatBRL(plan.priceCents)}
                    {plan.priceCents > 0 && (
                      <span className="text-xs font-normal text-muted-foreground">/mês</span>
                    )}
                  </p>
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    {plan.items.map((item) => (
                      <li key={item} className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/cadastro"
                    className={`inline-flex h-10 w-full items-center justify-center rounded-xl text-sm font-medium transition-opacity hover:opacity-90 ${
                      plan.featured
                        ? "bg-accent text-accent-foreground"
                        : "border border-border bg-surface text-foreground hover:bg-surface-muted"
                    }`}
                  >
                    Começar agora
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="mt-20 border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:px-6">
          <div className="flex items-center gap-2">
            <BrandMark />
            <span>· Fidelidade digital para negócios locais</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/demo" className="inline-flex min-h-10 items-center px-2 hover:text-foreground">
              Simulador
            </Link>
            <Link href="/privacidade" className="inline-flex min-h-10 items-center px-2 hover:text-foreground">
              Privacidade
            </Link>
            <Link href="/termos" className="inline-flex min-h-10 items-center px-2 hover:text-foreground">
              Termos
            </Link>
            <Link href="/login" className="inline-flex min-h-10 items-center px-2 hover:text-foreground">
              Acessar painel
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
