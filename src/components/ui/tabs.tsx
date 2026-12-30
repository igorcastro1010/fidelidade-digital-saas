"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface TabsContextValue {
  value: string;
  onChange: (value: string) => void;
  id: string;
}

const TabsContext = React.createContext<TabsContextValue | null>(null);

export function Tabs({
  value,
  onValueChange,
  className,
  children,
}: {
  value: string;
  onValueChange: (v: string) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const id = React.useId();
  return (
    <TabsContext.Provider value={{ value, onChange: onValueChange, id }}>
      <div className={cn("w-full", className)}>{children}</div>
    </TabsContext.Provider>
  );
}

export function TabsList({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const checkScroll = React.useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setCanScrollRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
  }, []);

  React.useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [checkScroll]);

  return (
    <div className="relative w-full sm:w-auto">
      <div
        ref={listRef}
        role="tablist"
        aria-label="Seções"
        onScroll={checkScroll}
        onKeyDown={(event) => {
          const tabs = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
          );
          const i = tabs.findIndex((tab) => tab === event.target);
          const index = {
            Home: 0,
            End: tabs.length - 1,
            ArrowRight: (i + 1) % tabs.length,
            ArrowLeft: (i + tabs.length - 1) % tabs.length,
          }[event.key];
          if (index === undefined) return;
          event.preventDefault();
          tabs[index]?.focus();
          tabs[index]?.click();
        }}
        className={cn(
          "bg-surface-muted inline-flex w-full items-center gap-1 overflow-x-auto scroll-smooth rounded-xl p-1 sm:w-auto",
          className,
        )}
      >
        {children}
      </div>
      {canScrollRight && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 right-1 bottom-1 w-8 rounded-r-xl bg-gradient-to-l from-surface-muted via-surface-muted/80 to-transparent"
        />
      )}
    </div>
  );
}

export function TabsTrigger({
  value,
  className,
  children,
}: {
  value: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ctx = React.useContext(TabsContext);
  if (!ctx) throw new Error("TabsTrigger must be used inside Tabs");
  const active = ctx.value === value;
  return (
    <button
      role="tab"
      tabIndex={active ? 0 : -1}
      id={`${ctx.id}-tab-${value}`}
      aria-controls={active ? `${ctx.id}-panel-${value}` : undefined}
      type="button"
      aria-selected={active}
      onClick={() => ctx.onChange(value)}
      className={cn(
        "inline-flex min-h-10 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-all sm:text-sm",
        active
          ? "bg-surface text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
          : "text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function TabsContent({
  value,
  className,
  children,
}: {
  value: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ctx = React.useContext(TabsContext);
  if (!ctx) throw new Error("TabsContent must be used inside Tabs");
  if (ctx.value !== value) return null;
  return (
    <div
      role="tabpanel"
      id={`${ctx.id}-panel-${value}`}
      aria-labelledby={`${ctx.id}-tab-${value}`}
      className={cn("mt-4", className)}
    >
      {children}
    </div>
  );
}
