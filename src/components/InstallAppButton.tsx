"use client";

import { useEffect, useState } from "react";
import { Download, Share2 } from "lucide-react";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface Window {
    medfreelaInstallPrompt?: InstallEvent | null;
  }
}

export default function InstallAppButton() {
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIsIOS(/iPhone|iPad|iPod/.test(navigator.userAgent));

    setInstallEvent(window.medfreelaInstallPrompt ?? null);

    const onInstall = (event: Event) => {
      event.preventDefault();
      window.medfreelaInstallPrompt = event as InstallEvent;
      setInstallEvent(event as InstallEvent);
    };
    const onAvailable = () => setInstallEvent(window.medfreelaInstallPrompt ?? null);
    const onInstalled = () => { setInstalled(true); setInstallEvent(null); window.medfreelaInstallPrompt = null; };
    window.addEventListener("beforeinstallprompt", onInstall);
    window.addEventListener("medfreela:installable", onAvailable);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstall);
      window.removeEventListener("medfreela:installable", onAvailable);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return <p className="text-sm text-gray-500">A aplicação já está instalada neste dispositivo.</p>;

  if (isIOS) {
    return (
      <p className="max-w-sm text-sm leading-6 text-gray-600">
        <Share2 size={17} className="mr-1 inline text-[#0B3C74]" aria-hidden="true" />
        No iPhone, toque em <strong>Partilhar</strong> no navegador, escolha <strong>Adicionar ao ecrã principal</strong> e confirme em <strong>Adicionar</strong>.
      </p>
    );
  }

  async function handleInstall() {
    if (installEvent) {
      try {
        await installEvent.prompt();
        await installEvent.userChoice;
      } catch {
        setShowHelp(true);
      } finally {
        window.medfreelaInstallPrompt = null;
        setInstallEvent(null);
      }
      return;
    }
    setShowHelp((current) => !current);
  }

  return (
    <div>
      <button type="button" onClick={handleInstall} aria-expanded={showHelp} aria-controls="medfreela-install-help" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#0B3C74] bg-white px-5 py-2.5 text-sm font-semibold text-[#0B3C74] hover:bg-slate-50">
        <Download size={17} aria-hidden="true" /> Instalar app
      </button>
      {showHelp && (
        <p id="medfreela-install-help" role="status" className="mt-3 max-w-md text-sm leading-6 text-gray-600">
          No menu do navegador, escolha “Instalar aplicação” ou “Adicionar ao ecrã principal”. Se essa opção não aparecer, tente no Chrome ou Edge.
        </p>
      )}
    </div>
  );
}
