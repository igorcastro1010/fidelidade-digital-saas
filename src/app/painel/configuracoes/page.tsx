"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { PanelShell } from "@/components/loyalty/panel-shell";
import { LogoUploader } from "@/components/loyalty/logo-uploader";
import { ModalityFlagsCard } from "@/components/loyalty/modality-flags-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ConfiguracoesPage() {
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [logoUrl, setLogoUrl] = React.useState("");
  const [primaryColor, setPrimaryColor] = React.useState("#14161A");
  const [accentColor, setAccentColor] = React.useState("#14B8A6");
  const [timezone, setTimezone] = React.useState("America/Fortaleza");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/tenants").then(async (res) => {
      if (!res.ok) return;
      const json = await res.json();
      const t = json.current;
      if (!t) return;
      setName(t.name || "");
      setSlug(t.slug || "");
      setDescription(t.description || "");
      setPhone(t.phone || "");
      setLogoUrl(t.logoUrl || "");
      setPrimaryColor(t.primaryColor || "#14161A");
      setAccentColor(t.accentColor || "#14B8A6");
      setTimezone(t.timezone || "America/Fortaleza");
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          description,
          phone,
          logoUrl: logoUrl || null,
          primaryColor,
          accentColor,
          timezone,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível salvar.");
        return;
      }
      toast.success("Configurações salvas!");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PanelShell
      title="Configurações"
      subtitle="Personalize identidade visual, URL pública e fuso horário."
    >
      <div className="space-y-6">
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Identidade do estabelecimento</CardTitle>
          <CardDescription>
            Quando a logo oficial estiver disponível, informe a URL HTTPS abaixo. Sem logo, o
            sistema exibe identificação textual provisória.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cfg-name">Nome comercial</Label>
                <Input id="cfg-name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cfg-slug">URL personalizada (/c/...)</Label>
                <Input id="cfg-slug" value={slug} onChange={(e) => setSlug(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Logo oficial (PNG, JPG ou WebP — máx. 2 MB)</Label>
              <LogoUploader logoUrl={logoUrl} onChange={setLogoUrl} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cfg-phone">Telefone / WhatsApp</Label>
                <Input id="cfg-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cfg-tz">Fuso horário</Label>
                <Select id="cfg-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                  <option value="America/Fortaleza">America/Fortaleza</option>
                  <option value="America/Sao_Paulo">America/Sao_Paulo</option>
                  <option value="America/Manaus">America/Manaus</option>
                  <option value="America/Recife">America/Recife</option>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cfg-desc">Descrição</Label>
              <Textarea
                id="cfg-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cfg-pc">Cor principal</Label>
                <input
                  id="cfg-pc"
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="h-10 w-full cursor-pointer rounded-lg border border-border p-1"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cfg-ac">Cor de destaque</Label>
                <input
                  id="cfg-ac"
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-10 w-full cursor-pointer rounded-lg border border-border p-1"
                />
              </div>
            </div>

            <Button type="submit" variant="accent" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Salvar alterações
            </Button>
          </form>
        </CardContent>
      </Card>
      <ModalityFlagsCard />
      </div>
    </PanelShell>
  );
}
