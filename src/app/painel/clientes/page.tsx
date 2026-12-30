"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { PanelShell } from "@/components/loyalty/panel-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateBR } from "@/lib/utils";

interface CustomerRow {
  id: string;
  publicCode: string;
  displayName: string;
  email: string;
  createdAt: string;
  cards: Array<{ cardId: string; campaignName: string; stampsCount: number; stampsRequired: number; status: string }>;
  availableRewards: Array<{ id: string; title: string }>;
}

export default function ClientesPage() {
  const [customers, setCustomers] = React.useState<CustomerRow[]>([]);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    const id = setTimeout(async () => {
      const res = await fetch(`/api/customers?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const json = await res.json();
        setCustomers(json.customers || []);
      }
    }, 200);
    return () => clearTimeout(id);
  }, [query]);

  return (
    <PanelShell title="Clientes" subtitle="Clientes cadastrados exclusivamente no seu estabelecimento.">
      <div className="mb-5 relative max-w-md">
        <Label htmlFor="clientes-busca" className="sr-only">
          Buscar cliente por nome, e-mail ou código
        </Label>
        <Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
        <Input
          id="clientes-busca"
          aria-label="Buscar cliente por nome, e-mail ou código"
          className="pl-9"
          placeholder="Buscar por nome, e-mail ou código..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {customers.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Nenhum cliente encontrado.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {customers.map((c) => (
            <Card key={c.id}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-all font-semibold text-foreground">{c.displayName}</p>
                    <p className="break-all text-xs text-muted-foreground">{c.email}</p>
                  </div>
                  <Badge variant="outline" className="font-mono">
                    {c.publicCode}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {c.cards.map((card) => (
                    <Badge key={card.cardId} className="whitespace-normal wrap-anywhere" variant="accent">
                      {card.campaignName}: {card.stampsCount}/{card.stampsRequired}
                    </Badge>
                  ))}
                  {c.availableRewards.length > 0 && (
                    <Badge variant="success">
                      {c.availableRewards.length} prêmio(s) disponível(is)
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Desde {formatDateBR(c.createdAt)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PanelShell>
  );
}
