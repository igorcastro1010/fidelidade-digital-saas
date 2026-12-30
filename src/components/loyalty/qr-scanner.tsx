"use client";

import * as React from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function QrScanner({ onScan }: { onScan: (value: string) => void }) {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const [active, setActive] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [manual, setManual] = React.useState("");

  const stopCamera = React.useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setActive(false);
  }, []);

  React.useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let rafId = 0;

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setError(null);

        const tick = () => {
          if (cancelled) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: "dontInvert",
              });
              if (decoded?.data) {
                stopCamera();
                onScan(decoded.data);
                return;
              }
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        setError(
          "Não foi possível acessar a câmera. Verifique as permissões ou cole o código abaixo.",
        );
        setActive(false);
      }
    }

    start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      stopCamera();
    };
  }, [active, onScan, stopCamera]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {!active ? (
          <Button variant="accent" onClick={() => setActive(true)}>
            <Camera className="h-4 w-4" />
            Ler QR pela câmera
          </Button>
        ) : (
          <Button variant="outline" onClick={stopCamera}>
            <CameraOff className="h-4 w-4" />
            Fechar câmera
          </Button>
        )}
      </div>

      {error && (
        <p className="rounded-xl bg-amber-soft px-3 py-2 text-xs text-amber">{error}</p>
      )}

      {active && (
        <div className="relative overflow-hidden rounded-2xl border border-border bg-black">
          <video ref={videoRef} playsInline muted className="aspect-square w-full object-cover" />
          <div className="pointer-events-none absolute inset-10 rounded-2xl border-2 border-accent/80" />
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (manual.trim()) {
            onScan(manual.trim());
            setManual("");
          }
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <Input
          placeholder="Cole o código do cartão, nome ou e-mail"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          aria-label="Cole o código do cartão, nome ou e-mail do cliente"
        />
        <Button type="submit" variant="outline" className="w-full sm:w-auto">
          <Search className="h-4 w-4" />
          Buscar
        </Button>
      </form>
    </div>
  );
}
