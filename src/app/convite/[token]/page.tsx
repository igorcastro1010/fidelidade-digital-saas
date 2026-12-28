"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AceitarConvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const handleAccept = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/staff/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: params.token }),
      });
      const data = await res.json();
      if (res.status === 401) {
        toast.info("Faça login ou crie uma conta para aceitar o convite.");
        router.push("/login");
        return;
      }
      if (!res.ok) {
        toast.error(data.error || "Não foi possível aceitar o convite.");
        return;
      }
      toast.success("Convite aceito! Redirecionando para o painel.");
      router.push("/painel");
      router.refresh();
    } catch {
      toast.error("Erro ao aceitar convite.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
      <div className="mb-6">
        <Link href="/">
          <BrandMark />
        </Link>
      </div>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <CardTitle>Convite de equipe</CardTitle>
          <CardDescription>
            Confirme abaixo para vincular sua conta ao estabelecimento que enviou este convite.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button variant="accent" className="w-full" onClick={handleAccept} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Aceitar convite
          </Button>
          <Link
            href="/login"
            className="block text-center text-xs text-muted-foreground hover:text-foreground"
          >
            Entrar com outra conta
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
