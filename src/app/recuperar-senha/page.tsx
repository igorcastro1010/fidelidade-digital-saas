"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export default function RecuperarSenhaPage() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${window.location.origin}/redefinir-senha`,
      });
      setSent(true);
      toast.success("Se o e-mail existir, enviaremos um link de redefinição.");
    } catch {
      toast.error("Não foi possível solicitar a recuperação agora.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background px-4 py-8">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="inline-flex min-h-11 items-center">
          <BrandMark />
        </Link>
      </div>

      <div className="mx-auto my-auto w-full max-w-md py-8">
        <Card>
          <CardHeader>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Recuperar senha</h1>
            <CardDescription>
              Informe seu e-mail cadastrado para receber o link de redefinição.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {sent ? (
              <div className="space-y-3 rounded-xl bg-accent-soft p-4 text-sm text-foreground">
                <div className="flex items-center gap-2 font-medium text-accent">
                  <MailCheck className="h-4 w-4" />
                  Solicitação registrada
                </div>
                <p className="text-xs text-muted-foreground">
                  Se houver uma conta cadastrada para <strong>{email}</strong>, enviamos as
                  instruções de redefinição de senha para o seu e-mail.
                </p>
                <Link
                  href="/login"
                  className="inline-flex min-h-10 items-center px-1 text-xs font-medium text-accent hover:underline"
                >
                  Voltar para o login
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reset-email">E-mail</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com.br"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Enviar link
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  <Link href="/login" className="inline-flex min-h-10 items-center px-1 text-accent hover:underline">
                    Voltar ao login
                  </Link>
                </p>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
