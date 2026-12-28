import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandMark } from "@/components/loyalty/brand-mark";
import { JoinCampaignButton } from "@/components/loyalty/join-campaign-button";
import { LoyaltyCard } from "@/components/loyalty/loyalty-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { listPublicCampaignsForTenant } from "@/services/campaign-service";
import { getPublicTenantBySlug } from "@/services/tenant-service";

export const dynamic = "force-dynamic";

export default async function PublicTenantPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tenant = await getPublicTenantBySlug(slug);
  if (!tenant) notFound();

  const campaigns = await listPublicCampaignsForTenant(tenant.id);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/carteira"
              className="rounded-xl px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-muted"
            >
              Minha carteira
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-8 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {tenant.name}
            </h1>
            <Badge variant={tenant.status === "active" ? "success" : "destructive"}>
              {tenant.status === "active" ? "Programa ativo" : "Temporariamente suspenso"}
            </Badge>
          </div>
          {tenant.description && (
            <p className="max-w-2xl text-sm text-muted-foreground">{tenant.description}</p>
          )}
        </div>

        {campaigns.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              Este estabelecimento ainda não publicou campanhas ativas.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {campaigns.map((camp) => (
              <div key={camp.id} className="space-y-3">
                <LoyaltyCard
                  tenantName={tenant.name}
                  tenantLogoUrl={tenant.logoUrl}
                  campaignName={camp.name}
                  rewardTitle={camp.rewardTitle}
                  stampsCount={0}
                  stampsRequired={camp.stampsRequired}
                  cardColor={camp.cardColor}
                  stampColor={camp.stampColor}
                  stampIcon={camp.stampIcon}
                  validUntil={camp.validUntil}
                />
                {camp.rulesText && (
                  <p className="px-1 text-xs leading-relaxed text-muted-foreground">
                    <strong>Regulamento:</strong> {camp.rulesText}
                  </p>
                )}
                {tenant.status === "active" && <JoinCampaignButton joinCode={camp.joinCode} />}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
