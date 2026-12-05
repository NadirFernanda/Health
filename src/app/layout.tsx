import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import PushPermissionPrompt from "@/components/PushPermissionPrompt";

export const metadata: Metadata = {
  title: "MedFreela — Encontra o teu próximo turno",
  description: "Plataforma angolana que liga médicos, enfermeiros e técnicos de saúde a clínicas e consultórios em todo o país.",
  manifest: "/manifest.json",
  icons: {
    icon: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MedFreela",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt">
      <head>
        <Script src="/install-prompt.js" strategy="beforeInteractive" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body suppressHydrationWarning>
        <PushPermissionPrompt />
        {children}
      </body>
    </html>
  );
}
