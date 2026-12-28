"use client";

import * as React from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ModalityFlagsCard() {
  const [enablePoints, setEnablePoints] = React.useState(false);
  const [enableCashback, setEnableCashback] = React.useState(false);
  const [pointsPerReal, setPointsPerReal] = React.useState(1);
  const [cashbackPct, setCashbackPct] = React.useState("5");
  const [validityDays, setValidityDays] = React.useState(90);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/modalities").then(async (res) => {
      if (!active || !res.ok) return;
      const json = await res.json();
      const s = json.settings;
      if (!s) return;
      setEnablePoints(Boolean(s.enablePoints));
      setEnableCashback(Boolean(s.enableCashback));
      setPointsPerReal(Number(s.pointsPerReal) || 1);
      setCashbackPct(((Number(s.cashbackPercentBps) || 0) / 100).toString());
      setValidityDays(Number(s.creditValidityDays) || 90);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const bps = Math.round(Math.max(0, Math.min(50, Number(cashbackPct.replace(",", ".")) || 0)) * 100);
      const res = await fetch("/api/modalities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enablePoints,
          enableCashback,
          pointsPerReal,
          cashbackPercentBps: bps,
          creditValidityDays: validityDays,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível salvar modalidades.");
        return;
      }
      toast.success("Modalidades de fidelidade atualizadas!");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Modalidades de fidelidade (Feature flags)</CardTitle>
        <CardDescription>
          <strong>Selos</strong> é a modalidade padrão ativa. Pontos e cashback interno ficam
          desativados por padrão até validação comercial (crédito interno não sacável).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-xl bg-surface-muted px-3.5 py-3">
          <div>
            <p className="text-sm font-medium text-foreground">Programa de Pontos</p>
            <p className="text-xs text-muted-foreground">Acumular pontos por valor gasto</p>
          </div>
          <Switch checked={enablePoints} onCheckedChange={setEnablePoints} aria-label="Ativar pontos" />
        </div>

        <div className="flex items-center justify-between rounded-xl bg-surface-muted px-3.5 py-3">
          <div>
            <p className="text-sm font-medium text-foreground">Cashback em crédito interno</p>
            <p className="text-xs text-muted-foreground">
              Percentual convertido em crédito para futuras compras (sem saque bancário)
            </p>
          </div>
          <Switch
            checked={enableCashback}
            onCheckedChange={setEnableCashback}
            aria-label="Ativar cashback interno"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="mod-pts">Pontos por R$ 1</Label>
            <Input
              id="mod-pts"
              type="number"
              min={1}
              max={100}
              value={pointsPerReal}
              onChange={(e) => setPointsPerReal(Number(e.target.value) || 1)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="mod-cb">Cashback (%)</Label>
            <Input
              id="mod-cb"
              value={cashbackPct}
              onChange={(e) => setCashbackPct(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="mod-val">Validade (dias)</Label>
            <Input
              id="mod-val"
              type="number"
              min={7}
              max={730}
              value={validityDays}
              onChange={(e) => setValidityDays(Number(e.target.value) || 90)}
            />
          </div>
        </div>

        <Button variant="outline" onClick={handleSave} disabled={saving}>
          Salvar modalidades
        </Button>
      </CardContent>
    </Card>
  );
}
