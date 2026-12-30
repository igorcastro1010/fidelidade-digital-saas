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

const emptySubscribe = () => () => {};

export default function LoginPage() {
  const ready = React.useSyncExternalStore(emptySubscribe, () => true, () => false);
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authClient.signIn.email({ email: email.trim(), password });
      if (res.error) {
        toast.error(res.error.message || "E-mail ou senha inválidos.");
        return;
      }
      toast.success("Login realizado com sucesso.");
      // Descobre destino apropriado com base nos vínculos da conta
      const meRes = await fetch("/api/me");
      if (meRes.ok) {
        const me = (await meRes.json()) as {
          role?: string;
          tenants?: Array<{ tenantId: string; role: string }>;
        };
        if (me.role === "superadmin") {
          router.push("/admin");
        } else if (me.tenants && me.tenants.length > 0) {
          router.push(me.tenants.every(t => t.role === "staff") ? "/painel/operacao" : "/painel");
        } else {
          router.push("/carteira");
        }
      } else {
        router.push("/carteira");
      }
      router.refresh();
    } catch {
      toast.error("Não foi possível conectar. Tente novamente.");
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
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Entrar no Seloo</h1>
            <CardDescription>
              Acesse sua carteira digital ou o painel do seu estabelecimento.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email">E-mail</Label>
                <Input
                  id="login-email"
                  disabled={!ready}
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="voce@exemplo.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="login-password">Senha</Label>
                  <Link
                    href="/recuperar-senha"
                    className="inline-flex min-h-10 items-center px-1 text-xs font-medium text-accent hover:underline"
                  >
                    Esqueci minha senha
                  </Link>
                </div>
                <Input
                  id="login-password"
                  disabled={!ready}
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={!ready || loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Entrar
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
              Não tem conta?{" "}
              <Link href="/cadastro" className="inline-flex min-h-10 items-center px-1 font-medium text-accent hover:underline">
                Criar conta
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
