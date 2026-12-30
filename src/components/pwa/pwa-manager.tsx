"use client";

import * as React from "react";
import { Bell, CheckCircle2, Download, RefreshCw, Share2, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaContextValue {
  isStandalone: boolean;
  canNativeInstall: boolean;
  triggerInstall: () => Promise<void>;
  openGuide: () => void;
}

const PwaContext = React.createContext<PwaContextValue>({
  isStandalone: false,
  canNativeInstall: false,
  triggerInstall: async () => {},
  openGuide: () => {},
});

export function usePwaInstall() {
  return React.useContext(PwaContext);
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mq = window.matchMedia?.("(display-mode: standalone)").matches ?? false;
  const iosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return mq || iosStandalone;
}

export function PwaManager({ children }: { children?: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = React.useState<BeforeInstallPromptEvent | null>(null);
  const [updateWaiting, setUpdateWaiting] = React.useState<ServiceWorker | null>(null);
  const [guideOpen, setGuideOpen] = React.useState(false);
  const [isStandalone, setIsStandalone] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone = detectStandalone();
    queueMicrotask(() => setIsStandalone(standalone));

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          if (reg.active && reg.waiting) setUpdateWaiting(reg.waiting);
          reg.addEventListener("updatefound", () => {
            const worker = reg.installing;
            // Capture the incumbent before the first installation can claim this page.
            if (!worker || !reg.active || reg.active === worker) return;
            worker.addEventListener("statechange", () => {
              if (worker.state === "installed") {
                setUpdateWaiting(worker);
              }
            });
          });
        })
        .catch(() => {
          // Silencioso em contexto não seguro
        });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      toast.success("Seloo instalado na sua tela inicial!");
    };
    const onOpenGuideEvent = () => setGuideOpen(true);

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    window.addEventListener("seloo:open-install-guide", onOpenGuideEvent);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      window.removeEventListener("seloo:open-install-guide", onOpenGuideEvent);
    };
  }, []);

  const triggerInstall = React.useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setIsStandalone(true);
        toast.success("Seloo instalado na sua tela inicial!");
      }
      setDeferredPrompt(null);
      return;
    }
    setGuideOpen(true);
  }, [deferredPrompt]);

  const handleUpdate = () => {
    updateWaiting?.postMessage({ type: "SKIP_WAITING" });
    window.location.reload();
  };

  const handleNotifications = async () => {
    if (!("Notification" in window)) {
      toast.info("Seu navegador não suporta notificações.");
      return;
    }
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      toast.info("Este aparelho não suporta Web Push.");
      return;
    }
    try {
      const response = await fetch("/api/push");
      if (!response.ok) return void toast.info("Entre na sua conta para ativar avisos.");
      const { vapidPublicKey, vapidConfigured } = await response.json();
      if (!vapidConfigured || !vapidPublicKey) return void toast.info("Avisos indisponíveis neste ambiente.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return void toast.info("Permissão de notificações não concedida.");
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration?.active) return void toast.info("Aguarde a instalação e tente novamente.");
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: vapidPublicKey,
      });
      const result = await fetch("/api/push", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!result.ok) throw new Error("Inscrição recusada");
      toast.success("Avisos de selos e prêmios da carteira ativados.");
    } catch {
      toast.error("Não foi possível ativar os avisos neste navegador.");
    }
  };

  return (
    <PwaContext.Provider
      value={{
        isStandalone,
        canNativeInstall: Boolean(deferredPrompt),
        triggerInstall,
        openGuide: () => setGuideOpen(true),
      }}
    >
      {updateWaiting && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-center gap-2 border-b border-border bg-surface p-3"
        >
          <span className="text-xs font-medium text-foreground">Nova versão disponível</span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="accent" onClick={handleUpdate}>
              <RefreshCw className="h-3.5 w-3.5" />
              Atualizar
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Fechar aviso de atualização"
              onClick={() => setUpdateWaiting(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {children}

      <Dialog
        open={guideOpen}
        onOpenChange={setGuideOpen}
        title="Instalar o aplicativo Seloo"
        description="Tenha seus cartões de fidelidade sempre à mão direto na tela inicial."
      >
        <div className="space-y-4 text-sm text-muted-foreground">
          {isStandalone ? (
            <div className="flex items-center gap-2 rounded-xl bg-success-soft p-3.5 text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="text-xs font-medium">O aplicativo já está instalado neste dispositivo.</span>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-3 rounded-xl bg-surface-muted p-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-foreground">
                  <Share2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-semibold text-foreground">iPhone / iPad (Safari)</p>
                  <p className="mt-1 text-xs leading-relaxed">
                    1. Toque no ícone <strong>Compartilhar</strong> na barra inferior do Safari.
                    <br />
                    2. Role e toque em <strong>Adicionar à Tela de Início</strong>.
                    <br />
                    3. Confirme tocando em <strong>Adicionar</strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-surface-muted p-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-foreground">
                  <Smartphone className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-semibold text-foreground">Android (Chrome)</p>
                  <p className="mt-1 text-xs leading-relaxed">
                    1. Toque no menu <strong>⋮</strong> no canto superior direito.
                    <br />
                    2. Escolha <strong>Instalar aplicativo</strong> ou{" "}
                    <strong>Adicionar à tela inicial</strong>.
                    <br />
                    3. Confirme a instalação.
                  </p>
                </div>
              </div>
            </>
          )}

          <div className="flex flex-wrap gap-2">
            {deferredPrompt && !isStandalone && (
              <Button variant="accent" size="sm" onClick={triggerInstall}>
                <Download className="h-3.5 w-3.5" />
                Instalar agora
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleNotifications}>
              <Bell className="h-3.5 w-3.5" />
              Ativar avisos da carteira
            </Button>
          </div>
        </div>
      </Dialog>
    </PwaContext.Provider>
  );
}

export function InstallAppButton({ className }: { className?: string }) {
  const { isStandalone, triggerInstall } = usePwaInstall();
  if (isStandalone) return null;
  return (
    <Button
      size="sm"
      variant="outline"
      className={className}
      onClick={() => triggerInstall()}
    >
      <Download className="h-3.5 w-3.5" />
      Instalar aplicativo
    </Button>
  );
}
