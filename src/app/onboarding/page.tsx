"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Store } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const SEGMENTS = [
  { value: "oficina", label: "Oficina / Auto center" },
  { value: "barbearia", label: "Barbearia" },
  { value: "restaurante", label: "Restaurante" },
  { value: "cafeteria", label: "Cafeteria" },
  { value: "pizzaria", label: "Pizzaria" },
  { value: "lava_jato", label: "Lava-jato" },
  { value: "salao", label: "Salão de beleza" },
  { value: "pet_shop", label: "Pet shop" },
  { value: "loja", label: "Loja / Varejo" },
  { value: "outro", label: "Outro" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [segment, setSegment] = React.useState("oficina");
  const [phone, setPhone] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [primaryColor, setPrimaryColor] = React.useState("#14161A");
  const [accentColor, setAccentColor] = React.useState("#14B8A6");
  const [timezone, setTimezone] = React.useState("America/Fortaleza");
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          segment,
          phone,
          description,
          primaryColor,
          accentColor,
          timezone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          toast.error("Faça login antes de cadastrar sua empresa.");
          router.push("/login");
          return;
        }
        toast.error(data.error || "Não foi possível criar o estabelecimento.");
        return;
      }
      toast.success(`Estabelecimento "${data.name}" criado!`);
      router.push("/painel/campanhas");
      router.refresh();
    } catch {
      toast.error("Erro de conexão ao criar estabelecimento.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto flex max-w-xl items-center justify-between">
        <Link href="/">
          <BrandMark />
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto mt-8 max-w-xl">
        <Card>
          <CardHeader>
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Store className="h-5 w-5" />
            </div>
            <CardTitle className="text-xl">Cadastrar estabelecimento</CardTitle>
            <CardDescription>
              Configure a identidade inicial da sua empresa. Você poderá personalizar tudo depois.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="onb-name">Nome comercial</Label>
                <Input
                  id="onb-name"
                  required
                  placeholder="Ex.: Oficina Central"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="onb-segment">Segmento</Label>
                  <Select
                    id="onb-segment"
                    value={segment}
                    onChange={(e) => setSegment(e.target.value)}
                  >
                    {SEGMENTS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="onb-tz">Fuso horário</Label>
                  <Select
                    id="onb-tz"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                  >
                    <option value="America/Fortaleza">America/Fortaleza</option>
                    <option value="America/Sao_Paulo">America/Sao_Paulo</option>
                    <option value="America/Manaus">America/Manaus</option>
                    <option value="America/Recife">America/Recife</option>
                    <option value="America/Belem">America/Belem</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onb-phone">Telefone / WhatsApp (opcional)</Label>
                <Input
                  id="onb-phone"
                  placeholder="(85) 99999-0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onb-desc">Descrição curta (opcional)</Label>
                <Textarea
                  id="onb-desc"
                  placeholder="Apresentação exibida na página de adesão dos clientes."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="onb-primary">Cor principal</Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="onb-primary"
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
                    />
                    <span className="font-mono text-xs text-muted-foreground">{primaryColor}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="onb-accent">Cor de destaque</Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="onb-accent"
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
                    />
                    <span className="font-mono text-xs text-muted-foreground">{accentColor}</span>
                  </div>
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Criar estabelecimento
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
