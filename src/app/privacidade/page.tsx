import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { BrandMark } from "@/components/loyalty/brand-mark";

export default function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex min-h-11 items-center">
            <BrandMark />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Início
          </Link>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-soft p-4 text-xs text-amber">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Aviso de revisão jurídica pendente:</strong> este texto é um modelo técnico
            inicial alinhado às boas práticas da LGPD (Lei nº 13.709/2018) e deve ser revisado por
            assessoria jurídica qualificada antes da operação comercial definitiva. Não constitui
            parecer ou conformidade jurídica definitiva.
          </p>
        </div>

        <article className="space-y-6 rounded-2xl border border-border bg-surface p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
          <header className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Política de Privacidade — Seloo
            </h1>
            <p className="text-xs">Última atualização: 28 de dezembro de 2026</p>
          </header>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">1. Dados coletados</h2>
            <p>
              Coletamos nome, endereço de e-mail, telefone (quando informado), registro de
              consentimento, histórico de participação em programas de fidelidade (selos,
              recompensas, datas e estabelecimento emissor) e dados técnicos mínimos de sessão para
              segurança e prevenção a fraudes.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">2. Finalidades do tratamento</h2>
            <p>
              Os dados são utilizados para: (a) criar e manter sua conta e carteira digital; (b)
              registrar selos e validar resgates com segurança; (c) exibir relatórios agregados ao
              estabelecimento participante; (d) enviar comunicações essenciais da conta e
              notificações opt-in quando expressamente autorizadas; e (e) prevenir uso indevido ou
              fraudes.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">3. Direitos do titular</h2>
            <p>
              Em sua carteira (aba <strong>Perfil</strong>), você pode exercer a qualquer momento:
              acesso e exportação dos seus dados em formato JSON estruturado, revogação de
              consentimento de notificações e exclusão/anonimização da conta.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">4. Retenção e exclusão</h2>
            <p>
              Dados pessoais ficam armazenados enquanto a conta estiver ativa ou pelo prazo
              necessário para obrigações legais, segurança e auditoria. Ao solicitar exclusão, o
              nome, e-mail e telefone são anonimizados, preservando apenas registros estatísticos e
              de integridade sem identificação direta.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">5. Responsabilidades e isolamento</h2>
            <p>
              Cada estabelecimento é responsável pelas regras de sua campanha e pelo atendimento ao
              cliente. Os dados são isolados logicamente por empresa para impedir acesso indevido
              entre estabelecimentos distintos.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
