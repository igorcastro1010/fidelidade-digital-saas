"use client";

import * as React from "react";
import QRCode from "qrcode";
import { cn } from "@/lib/utils";

export function QrCodeDisplay({
  value,
  size = 180,
  label = "Código QR",
  className,
}: {
  value: string;
  size?: number;
  label?: string;
  className?: string;
}) {
  const [rendered, setRendered] = React.useState<{ value: string; url: string }>({
    value: "",
    url: "",
  });

  React.useEffect(() => {
    let active = true;
    if (!value) return;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#111214",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setRendered({ value, url });
      })
      .catch(() => {
        if (active) setRendered({ value, url: "" });
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  const dataUrl = value && rendered.value === value ? rendered.url : "";

  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-2xl border border-border bg-white p-3 shadow-sm",
        className,
      )}
    >
      {dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={dataUrl} alt={label} width={size} height={size} className="block rounded-lg" />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="animate-pulse rounded-lg bg-neutral-100"
          aria-label="Gerando QR Code"
        />
      )}
    </div>
  );
}
