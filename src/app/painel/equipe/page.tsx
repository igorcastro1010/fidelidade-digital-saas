"use client";

import * as React from "react";
import { Copy, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { PanelShell } from "@/components/loyalty/panel-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTimeBR } from "@/lib/utils";

interface StaffData {
  members: Array<{
    membershipId: string;
    name: string;
    email: string;
    role: string;
    active: boolean;
  }>;
  invitations: Array<{
    id: string;
    email: string;
    role: string;
    token: string;
    status: string;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    actorName: string | null;
    entityType: string;
    createdAt: string;
  }>;
}

const ROLE_LABEL: Record<string, string> = {
  owner: "Proprietário",
  manager: "Gerente",
  staff: "Funcionário",
};

export default function EquipePage() {
  const [data, setData] = React.useState<StaffData | null>(null);
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<"manager" | "staff">("staff");
  const [lastInviteUrl, setLastInviteUrl] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/staff");
    if (res.ok) {
      setData((await res.json()) as StaffData);
    } else {
      const err = await res.json();
      toast.error(err.error || "Sem permissão para gerenciar equipe.");
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/staff").then(async (res) => {
      if (!active) return;
      if (res.ok) {
        setData((await res.json()) as StaffData);
      } else {
        const err = await res.json();
        toast.error(err.error || "Sem permissão para gerenciar equipe.");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Erro ao enviar convite.");
        return;
      }
      setLastInviteUrl(json.inviteUrl);
      setEmail("");
      toast.success("Convite criado!");
      await load();
    } finally {
      setLoading(false);
    }
  };

  const toggleMember = async (membershipId: string, active: boolean) => {
    const res = await fetch("/api/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ membershipId, active }),
    });
    if (res.ok) {
      toast.success(active ? "Acesso reativado." : "Acesso revogado.");
      await load();
    } else {
      const j = await res.json();
      toast.error(j.error || "Não foi possível atualizar.");
    }
  };

  return (
    <PanelShell
      title="Equipe e auditoria"
      subtitle="Convide funcionários, defina permissões e acompanhe o registro de operações."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Convidar membro</CardTitle>
              <CardDescription>
                Sem Resend configurado, o convite fica na caixa local e o link pode ser copiado
                abaixo.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleInvite} className="grid gap-3 sm:grid-cols-12">
                <div className="space-y-1.5 sm:col-span-6">
                  <Label htmlFor="inv-email">E-mail</Label>
                  <Input
                    id="inv-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="funcionario@empresa.com.br"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-3">
                  <Label htmlFor="inv-role">Papel</Label>
                  <Select
                    id="inv-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as "manager" | "staff")}
                  >
                    <option value="staff">Funcionário</option>
                    <option value="manager">Gerente</option>
                  </Select>
                </div>
                <div className="flex items-end sm:col-span-3">
                  <Button type="submit" variant="accent" className="w-full" disabled={loading}>
                    <UserPlus className="h-4 w-4" />
                    Convidar
                  </Button>
                </div>
              </form>

              {lastInviteUrl && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-accent-soft p-3 text-xs">
                  <span className="truncate font-mono text-accent">{lastInviteUrl}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard?.writeText(lastInviteUrl);
                      toast.success("Link copiado!");
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copiar
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Membros da equipe</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {data?.members.map((m) => (
                <div
                  key={m.membershipId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-muted px-3.5 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground">{m.name}</p>
                    <p className="text-xs text-muted-foreground">{m.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={m.active ? "accent" : "destructive"}>
                      {ROLE_LABEL[m.role] || m.role}
                      {!m.active ? " (Inativo)" : ""}
                    </Badge>
                    {m.role !== "owner" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleMember(m.membershipId, !m.active)}
                      >
                        {m.active ? "Desativar" : "Reativar"}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Logs de auditoria</CardTitle>
              <CardDescription>Últimas 40 ações registradas no estabelecimento.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {data?.auditLogs.map((log) => (
                <div key={log.id} className="rounded-xl bg-surface-muted p-3 text-xs">
                  <p className="font-mono font-medium text-foreground">{log.action}</p>
                  <p className="text-muted-foreground">
                    {log.actorName || "Sistema"} · {formatDateTimeBR(log.createdAt)}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </PanelShell>
  );
}
