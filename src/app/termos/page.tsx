import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { BrandMark } from "@/components/loyalty/brand-mark";

export default function TermosPage() {
  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex min-h-11 items-center">
            <BrandMark />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm text-muted-foreground hover:bg-surface-muted hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Início
          </Link>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-soft p-4 text-xs text-amber">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Aviso de revisão jurídica pendente:</strong> estes termos representam uma
            minuta operacional inicial e dependem de validação jurídica formal antes do início de
            operações comerciais pagas.
          </p>
        </div>

        <article className="space-y-6 rounded-2xl border border-border bg-surface p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <header className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Termos de Uso — Seloo
            </h1>
            <p className="text-xs">Última atualização: 28 de dezembro de 2026</p>
          </header>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">1. Objeto da plataforma</h2>
            <p>
              O Seloo é uma plataforma SaaS multiempresa para criação e operação de programas
              digitais de fidelidade (selos, recompensas e recursos configuráveis). Os créditos e
              recompensas são exclusivos de cada estabelecimento e não possuem valor monetário
              sacável nem constituem serviço bancário ou financeiro.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">2. Uso adequado e antifraude</h2>
            <p>
              É proibido tentar fraudar selos, reutilizar QR Codes expirados, compartilhar
              credenciais de equipe ou tentar acessar dados de outros estabelecimentos. Operações
              suspeitas podem ser auditadas, estornadas com justificativa e resultar na suspensão
              da conta.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">3. Responsabilidade dos estabelecimentos</h2>
            <p>
              O estabelecimento define suas próprias campanhas, prazos, critérios de elegibilidade e
              cumprimento das recompensas prometidas aos seus clientes. Alterações de campanha não
              devem prejudicar direitos já adquiridos em cartões concluídos.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">4. Planos e ambiente de teste</h2>
            <p>
              Valores, limites e funcionalidades de planos são configuráveis e apresentados antes da
              contratação. Durante os testes, nenhuma cobrança financeira real
              é realizada.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">5. Privacidade e encerramento</h2>
            <p>
              O tratamento de dados pessoais segue a{" "}
              <Link href="/privacidade" className="inline-flex min-h-11 items-center text-accent underline">
                Política de Privacidade
              </Link>
              . O usuário pode solicitar exclusão/anonimização de seus dados pessoais pela carteira
              digital.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
