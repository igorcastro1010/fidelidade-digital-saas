import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  showText = true,
}: {
  className?: string;
  showText?: boolean;
}) {
  return (
    <span className={cn("inline-flex min-h-10 items-center gap-2 py-1 font-semibold tracking-tight", className)}>
      <span
        aria-hidden="true"
        className="flex h-7 w-7 items-center justify-center rounded-lg bg-foreground text-background"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4">
          <circle cx="12" cy="12" r="7.5" />
          <path d="M9 12.2l2 2 4-4.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {showText && <span className="text-base">Seloo</span>}
    </span>
  );
}
