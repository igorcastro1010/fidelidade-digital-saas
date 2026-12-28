import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Seloo — Fidelidade Digital",
    short_name: "Seloo",
    description:
      "Cartões fidelidade digitais com QR Code antifraude, selos, recompensas e relatórios.",
    start_url: "/carteira",
    display: "standalone",
    background_color: "#f7f7f5",
    theme_color: "#111214",
    lang: "pt-BR",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Minha Carteira",
        short_name: "Carteira",
        url: "/carteira",
      },
      {
        name: "Operação de Balcão",
        short_name: "Balcão",
        url: "/painel/operacao",
      },
    ],
  };
}
