"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, PlusCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function JoinCampaignButton({ joinCode }: { joinCode: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const handleJoin = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinCode, marketingConsent: true }),
      });
      const data = await res.json();
      if (res.status === 401) {
        toast.info("Crie sua conta ou faça login para receber seu cartão.");
        router.push("/cadastro");
        return;
      }
      if (!res.ok) {
        toast.error(data.error || "Não foi possível entrar na campanha.");
        return;
      }
      toast.success("Cartão adicionado à sua carteira!");
      router.push("/carteira");
      router.refresh();
    } catch {
      toast.error("Erro ao conectar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="accent" className="w-full" onClick={handleJoin} disabled={loading}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
      Quero meu cartão digital
    </Button>
  );
}
