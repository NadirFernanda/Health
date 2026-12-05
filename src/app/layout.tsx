import type { Metadata, Viewport } from "next";
import "./globals.css";
import PushPermissionPrompt from "@/components/PushPermissionPrompt";

export const metadata: Metadata = {
  title: "MedFreela — Encontra o teu próximo turno",
  description: "Plataforma angolana que liga médicos, enfermeiros e técnicos de saúde a clínicas e consultórios em todo o país.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MedFreela",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B3C74",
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
