"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { authClient } from "@/lib/auth-client";

export default function CadastroPage() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [accountType, setAccountType] = React.useState<"customer" | "business">("customer");
  const [lgpdAccepted, setLgpdAccepted] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lgpdAccepted) {
      toast.error("Aceite o consentimento de tratamento de dados (LGPD) para continuar.");
      return;
    }
    if (password.length < 8) {
      toast.error("A senha deve ter pelo menos 8 caracteres.");
      return;
    }
    setLoading(true);
    try {
      const res = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      if (res.error) {
        toast.error(res.error.message || "Não foi possível criar a conta.");
        return;
      }
      const consent = await fetch("/api/me/lgpd", { method: "POST" });
      if (!consent.ok) {
        toast.error("Conta criada, mas faltou registrar o aceite. Entre em contato com o suporte.");
        return;
      }
      toast.success("Conta criada com sucesso!");
      router.push(accountType === "business" ? "/onboarding" : "/carteira");
      router.refresh();
    } catch {
      toast.error("Erro ao criar conta. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background px-4 py-8">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link href="/">
          <BrandMark />
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto my-auto w-full max-w-md py-8">
        <Card>
          <CardHeader>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Criar conta</h1>
            <CardDescription>Escolha como você deseja usar o Seloo.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-muted p-1">
              <button
                type="button"
                onClick={() => setAccountType("customer")}
                className={`min-h-10 cursor-pointer rounded-lg px-2 py-2 text-xs font-medium transition-all ${
                  accountType === "customer"
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-muted-foreground"
                }`}
              >
                Sou cliente
              </button>
              <button
                type="button"
                onClick={() => setAccountType("business")}
                className={`min-h-10 cursor-pointer rounded-lg px-2 py-2 text-xs font-medium transition-all ${
                  accountType === "business"
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-muted-foreground"
                }`}
              >
                Tenho um negócio
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="signup-name">Nome completo</Label>
                <Input
                  id="signup-name"
                  required
                  placeholder="Seu nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-email">E-mail</Label>
                <Input
                  id="signup-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="voce@exemplo.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-password">Senha (mínimo 8 caracteres)</Label>
                <Input
                  id="signup-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Crie uma senha forte"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="space-y-1 text-xs text-muted-foreground">
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={lgpdAccepted}
                    onChange={(e) => setLgpdAccepted(e.target.checked)}
                    className="h-4 w-4 shrink-0 rounded border-border accent-accent"
                  />
                  Concordo com os Termos de Uso e com a Política de Privacidade.
                </label>
                <div className="flex flex-wrap gap-x-4">
                  <Link href="/termos" className="inline-flex min-h-11 items-center text-accent underline">
                    Termos de Uso
                  </Link>
                  <Link href="/privacidade" className="inline-flex min-h-11 items-center text-accent underline">
                    Política de Privacidade
                  </Link>
                </div>
                <p>Você pode exportar ou excluir seus dados a qualquer momento.</p>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {accountType === "business" ? "Criar conta e cadastrar empresa" : "Criar conta"}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
              Já possui conta?{" "}
              <Link href="/login" className="inline-flex min-h-10 items-center px-1 font-medium text-accent hover:underline">
                Entrar
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
