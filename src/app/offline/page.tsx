import Link from "next/link";
import { WifiOff } from "lucide-react";
import { BrandMark } from "@/components/loyalty/brand-mark";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <BrandMark />
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-muted text-muted-foreground">
        <WifiOff className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-semibold text-foreground">Você está sem conexão</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Por segurança, registro de selos, resgates e login exigem conexão ativa com a internet.
        Reconecte e tente novamente.
      </p>
      <Link
        href="/carteira"
        className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
      >
        Tentar novamente
      </Link>
    </div>
  );
}
