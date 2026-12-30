"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircle2, Gift, Share2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { StampIcon } from "@/components/loyalty/stamp-icon";
import { cn, formatDateBR, getInitials } from "@/lib/utils";

export interface LoyaltyCardProps {
  tenantName: string;
  tenantSlug?: string;
  tenantLogoUrl?: string | null;
  campaignName: string;
  rewardTitle: string;
  customerName?: string;
  stampsCount: number;
  stampsRequired: number;
  cycleNumber?: number;
  cardColor?: string;
  stampColor?: string;
  stampIcon?: string;
  validUntil?: string | Date | null;
  rewardAvailable?: boolean;
  compact?: boolean;
  showShare?: boolean;
  footerSlot?: React.ReactNode;
  className?: string;
}

export function LoyaltyCard({
  tenantName,
  tenantSlug,
  tenantLogoUrl,
  campaignName,
  rewardTitle,
  customerName,
  stampsCount,
  stampsRequired,
  cycleNumber = 1,
  cardColor = "#14161A",
  stampColor = "#14B8A6",
  stampIcon = "wrench",
  validUntil,
  rewardAvailable = false,
  compact = false,
  showShare = false,
  footerSlot,
  className,
}: LoyaltyCardProps) {
  const prefersReduced = useReducedMotion();
  const safeTotal = Math.max(1, Math.min(20, stampsRequired));
  const safeCount = Math.max(0, Math.min(safeTotal, stampsCount));
  const remaining = Math.max(0, safeTotal - safeCount);
  const pct = Math.round((safeCount / safeTotal) * 100);
  const completed = rewardAvailable || safeCount >= safeTotal;

  const gridCols =
    safeTotal <= 6
      ? "grid-cols-3 sm:grid-cols-6"
      : safeTotal <= 8
        ? "grid-cols-4"
        : safeTotal <= 10
          ? "grid-cols-5"
          : "grid-cols-5 sm:grid-cols-6";

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined" && tenantSlug
        ? `${window.location.origin}/c/${tenantSlug}`
        : typeof window !== "undefined"
          ? window.location.origin
          : "";
    // Compartilhamento seguro: nunca inclui códigos privados de resgate nem tokens QR
    const text = completed
      ? `Completei meu cartão "${campaignName}" em ${tenantName} pelo Seloo!`
      : `Estou com ${safeCount}/${safeTotal} selos em "${campaignName}" (${tenantName}). Participe também:`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${tenantName} — ${campaignName}`, text, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${shareUrl}`.trim());
      toast.success("Link público do cartão copiado!");
    } catch {
      // usuário cancelou compartilhamento
    }
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[22px] border border-white/10 text-white shadow-[0_14px_34px_rgba(0,0,0,0.16)]",
        compact ? "p-4" : "p-5 sm:p-6",
        completed && !prefersReduced && "ring-2 ring-emerald-400/50",
        className,
      )}
      style={{ backgroundColor: cardColor }}
    >
      {/* Brilho sutil no canto superior direito */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: completed ? "#34d399" : stampColor }}
      />

      <div className="relative z-10 flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          {tenantLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tenantLogoUrl}
              alt={tenantName}
              className="h-10 w-10 shrink-0 rounded-xl bg-white/10 object-cover"
            />
          ) : (
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold tracking-wider"
              style={{ backgroundColor: `${stampColor}2A`, color: stampColor }}
            >
              {getInitials(tenantName)}
            </div>
          )}
          <div className="min-w-0">
            <p className="wrap-anywhere text-[11px] font-medium tracking-wider text-white/70 uppercase">
              {tenantName}
            </p>
            <h2 className="wrap-anywhere text-base font-semibold tracking-tight text-white">
              {campaignName}
            </h2>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {showShare && (
            <button
              type="button"
              onClick={handleShare}
              aria-label="Compartilhar cartão"
              title="Compartilhar link público da campanha"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/85 transition-colors hover:bg-white/20"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          )}
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 tabular-nums">
            Ciclo {cycleNumber}
          </span>
        </div>
      </div>

      {/* Grade de selos */}
      <div className={cn("relative z-10 mt-5 grid gap-1.5 sm:gap-2.5", gridCols)}>
        {Array.from({ length: safeTotal }).map((_, index) => {
          const filled = index < safeCount;
          return (
            <div
              key={index}
              role="img"
              className={cn(
                "relative flex aspect-square items-center justify-center rounded-2xl border transition-colors",
                filled
                  ? "border-transparent text-white"
                  : "border-white/20 bg-white/5 text-white/70",
              )}
              style={filled ? { backgroundColor: stampColor } : undefined}
              aria-label={`Selo ${index + 1} de ${safeTotal}: ${filled ? "preenchido" : "pendente"}`}
            >
              <AnimatePresence mode="wait">
                {filled ? (
                  <motion.div
                    key="filled"
                    initial={prefersReduced ? false : { scale: 0.4, opacity: 0, rotate: -18 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 22 }
                    }
                  >
                    <StampIcon name={stampIcon} className="h-4 w-4 sm:h-5 sm:w-5" />
                  </motion.div>
                ) : (
                  <motion.span
                    key="empty"
                    initial={prefersReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-[11px] font-medium tabular-nums"
                  >
                    {index + 1}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Barra de progresso e recompensa */}
      <div className="relative z-10 mt-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-white/90">
            <Gift className="h-3.5 w-3.5 shrink-0" style={{ color: stampColor }} />
            <span className="wrap-anywhere">{rewardTitle}</span>
          </span>
          <span className="shrink-0 font-semibold text-white tabular-nums">
            {safeCount}/{safeTotal}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: completed ? "#34d399" : stampColor }}
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={prefersReduced ? { duration: 0 } : { duration: 0.35, ease: "easeOut" }}
          />
        </div>

        {!completed && safeCount > 0 && (
          <p className="text-[11px] font-medium text-white/80">
            {remaining === 1
              ? "Falta apenas 1 selo para desbloquear sua recompensa!"
              : `Faltam ${remaining} selos para desbloquear sua recompensa.`}
          </p>
        )}

        <AnimatePresence>
          {completed && (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              transition={prefersReduced ? { duration: 0 } : { duration: 0.28 }}
              className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/18 px-3 py-2 text-xs font-medium text-emerald-100"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>Meta concluída! Apresente seu cartão no balcão para resgatar.</span>
              <CheckCircle2 className="ml-auto h-4 w-4 shrink-0" />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-white/70">
          <span>{customerName ? `Cliente: ${customerName}` : "Cartão digital Seloo"}</span>
          <span>
            {validUntil ? `Válido até ${formatDateBR(validUntil)}` : "Sem data de validade"}
          </span>
        </div>

        {footerSlot && <div className="pt-2">{footerSlot}</div>}
      </div>
    </div>
  );
}
