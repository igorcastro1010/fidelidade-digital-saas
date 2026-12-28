import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { PwaManager } from "@/components/pwa/pwa-manager";
import { ThemeProvider } from "@/components/ui/theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Seloo — Fidelidade Digital para Negócios Locais",
    template: "%s | Seloo",
  },
  description:
    "Plataforma SaaS multiempresa de cartões fidelidade digitais com QR Code antifraude, selos, recompensas, relatórios e PWA instalável.",
  applicationName: "Seloo",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Seloo",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0c" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <PwaManager>
            {children}
          </PwaManager>
          <Toaster
            position="bottom-center"
            richColors
            closeButton
            toastOptions={{
              className: "mb-16 lg:mb-2",
              duration: 3500,
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
