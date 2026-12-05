"use client";

import { useEffect, useState } from "react";
import { Download, Share2 } from "lucide-react";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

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

    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
    };
    const onInstalled = () => { setInstalled(true); setInstallEvent(null); };
    window.addEventListener("beforeinstallprompt", onInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return <p className="text-sm text-gray-500">A aplicação já está instalada neste dispositivo.</p>;

  async function handleInstall() {
    if (installEvent) {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === "accepted") setInstallEvent(null);
      return;
    }
    setShowHelp((current) => !current);
  }

  return (
    <div>
      <button type="button" onClick={handleInstall} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#0B3C74] bg-white px-5 py-2.5 text-sm font-semibold text-[#0B3C74] hover:bg-slate-50">
        <Download size={17} aria-hidden="true" /> {installEvent ? "Instalar aplicação" : "Como instalar"}
      </button>
      {showHelp && (
        <p role="status" className="mt-3 max-w-md text-sm leading-6 text-gray-600">
          {isIOS ? <><Share2 size={15} className="mr-1 inline" aria-hidden="true" /> No Safari, toque em Partilhar e escolha “Adicionar ao ecrã principal”.</> : "No menu do seu navegador, escolha “Instalar aplicação” ou “Adicionar ao ecrã principal”."}
        </p>
      )}
    </div>
  );
}
