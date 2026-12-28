"use client";

import * as React from "react";
import { Bell, Download, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] = React.useState<BeforeInstallPromptEvent | null>(null);
  const [updateWaiting, setUpdateWaiting] = React.useState<ServiceWorker | null>(null);
  const [guideOpen, setGuideOpen] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        if (reg.waiting) setUpdateWaiting(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              setUpdateWaiting(worker);
            }
          });
        });
      })
      .catch(() => {
        // Silencioso se SW não puder registrar em contexto inseguro
      });

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        toast.success("Seloo instalado na sua tela inicial!");
      }
      setDeferredPrompt(null);
      return;
    }
    setGuideOpen(true);
  };

  const handleUpdate = () => {
    updateWaiting?.postMessage({ type: "SKIP_WAITING" });
    window.location.reload();
  };

  const handleNotifications = async () => {
    if (!("Notification" in window)) {
      toast.info("Seu navegador não suporta notificações.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      toast.success("Notificações ativadas!");
    } else {
      toast.info("Permissão de notificações não concedida.");
    }
  };

  return (
    <>
      {updateWaiting && (
        <div className="fixed right-4 bottom-20 z-50 flex items-center gap-2 rounded-2xl border border-border bg-surface p-3 shadow-lg lg:bottom-4">
          <span className="text-xs font-medium text-foreground">Nova versão disponível</span>
          <Button size="sm" variant="accent" onClick={handleUpdate}>
            <RefreshCw className="h-3.5 w-3.5" />
            Atualizar
          </Button>
        </div>
      )}

      {deferredPrompt && (
        <div className="fixed bottom-20 left-4 z-40 lg:bottom-4">
          <Button size="sm" variant="default" className="shadow-lg" onClick={handleInstall}>
            <Download className="h-3.5 w-3.5" />
            Instalar Seloo
          </Button>
        </div>
      )}

      <Dialog
        open={guideOpen}
        onOpenChange={setGuideOpen}
        title="Instalar o Seloo no celular"
        description="Acesse sua carteira direto da tela inicial, sem precisar de loja de aplicativos."
      >
        <div className="space-y-4 text-sm text-muted-foreground">
          <div className="rounded-xl bg-surface-muted p-3.5">
            <p className="font-semibold text-foreground">iPhone (Safari)</p>
            <p className="mt-1 text-xs">
              Toque em <strong>Compartilhar</strong> e depois em{" "}
              <strong>Adicionar à Tela de Início</strong>.
            </p>
          </div>
          <div className="rounded-xl bg-surface-muted p-3.5">
            <p className="font-semibold text-foreground">Android (Chrome)</p>
            <p className="mt-1 text-xs">
              Abra o menu (<strong>⋮</strong>) e toque em{" "}
              <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleNotifications}>
            <Bell className="h-3.5 w-3.5" />
            Ativar notificações (opcional)
          </Button>
        </div>
      </Dialog>
    </>
  );
}
