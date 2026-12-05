"use client";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/nav";
import { useRouter } from "next/navigation";
import { CheckCircle, XCircle, CalendarClock, Building2, Star, Unlock, Wallet, Bell, BellRing, FileText, MessageCircle, type LucideIcon } from "lucide-react";
import { requestPushPermission } from "@/components/PushPermissionPrompt";

interface Notificacao {
  id: string;
  tipo: string;
  titulo: string;
  corpo: string;
  href?: string;
  lida: boolean;
  criadoEm: string;
}


const iconeMap: Record<string, LucideIcon> = {
  // Real DB values
  PLANTAO: CalendarClock,
  PAGAMENTO: Wallet,
  CANDIDATURA: CheckCircle,
  CONTRATO: FileText,
  MENSAGEM: MessageCircle,
  VERIFICACAO_CONCLUIDA: Unlock,
  VERIFICACAO_RECUSADA: XCircle,
  support_ticket_user_reply: MessageCircle,
  support_ticket_status_changed: Bell,
  // Legacy
  CANDIDATURA_ACEITE: CheckCircle,
  CANDIDATURA_RECUSADA: XCircle,
  TURNO_AMANHA: CalendarClock,
  RESERVA_CONFIRMADA: Building2,
  AVALIACAO_RECEBIDA: Star,
  PAGAMENTO_PROCESSADO: Wallet,
};

const corMap: Record<string, string> = {
  // Real DB values
  PLANTAO: "bg-blue-50",
  PAGAMENTO: "bg-emerald-50",
  CANDIDATURA: "bg-green-50",
  CONTRATO: "bg-[#0B3C74]/5",
  MENSAGEM: "bg-blue-50",
  VERIFICACAO_CONCLUIDA: "bg-brand-50",
  VERIFICACAO_RECUSADA: "bg-red-50",
  support_ticket_user_reply: "bg-blue-50",
  support_ticket_status_changed: "bg-gray-50",
  // Legacy
  CANDIDATURA_ACEITE: "bg-green-50",
  CANDIDATURA_RECUSADA: "bg-red-50",
  TURNO_AMANHA: "bg-blue-50",
  RESERVA_CONFIRMADA: "bg-[#0B3C74]/5",
  AVALIACAO_RECEBIDA: "bg-yellow-50",
  PAGAMENTO_PROCESSADO: "bg-emerald-50",
};

function tempoRelativo(iso: string): string {
  const agora = new Date();
  const dt = new Date(iso);
  const diffMin = Math.floor((agora.getTime() - dt.getTime()) / 60000);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `há ${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  return `há ${diffD} dia(s)`;
}

export default function Notificacoes() {
  const router = useRouter();
  const [lista, setLista] = useState<Notificacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | null>(null);
  const naoLidas = lista.filter((n) => !n.lida).length;

  useEffect(() => {
    if ("Notification" in window) setPushPermission(Notification.permission);
  }, []);

  useEffect(() => {
    fetch("/api/notificacoes")
      .then((res) => res.ok ? res.json() : Promise.reject())
      .then((data: Notificacao[]) => {
        setLista(Array.isArray(data) ? data : []);
      })
      .catch(() => setErro(true))
      .finally(() => setLoading(false));
  }, []);

  const marcarTodasLidas = async () => {
    await fetch("/api/notificacoes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    setLista((prev) => prev.map((n) => ({ ...n, lida: true })));
  };

  const marcarLida = async (id: string) => {
    await fetch("/api/notificacoes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [id] }),
    });
    setLista((prev) => prev.map((n) => n.id === id ? { ...n, lida: true } : n));
  };

  const handleClick = (n: Notificacao) => {
    if (!n.lida) {
      marcarLida(n.id);
    }
    if (n.href) router.push(n.href);
  };

  if (loading) {
    return (
      <div>
        <TopBar titulo="Notificações" back="/medico" />
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-2 border-[#0B3C74] border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <TopBar
        titulo={`Notificações${naoLidas > 0 ? ` (${naoLidas})` : ""}`}
        back="/medico"
        actions={
          naoLidas > 0 ? (
            <button onClick={marcarTodasLidas} className="text-xs text-brand-500 font-semibold">
              Marcar todas lidas
            </button>
          ) : undefined
        }
      />

      {erro && <p role="alert" className="mx-4 mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">Não foi possível carregar as notificações. Actualize a página para tentar novamente.</p>}

      {pushPermission === "default" && (
        <div className="mx-4 mt-3 flex items-start gap-3 bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3">
          <BellRing size={18} className="mf-icon-primary shrink-0 mt-0.5" strokeWidth={1.75} />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-blue-800">Recebe notificações em tempo real</p>
            <p className="text-xs text-blue-600 mt-0.5">Ativa para saber quando uma clínica responde à tua candidatura.</p>
          </div>
          <button
            onClick={async () => {
              const ok = await requestPushPermission();
              setPushPermission(ok ? "granted" : "denied");
            }}
            className="shrink-0 text-xs font-bold text-white bg-blue-600 px-3 py-1.5 rounded-xl"
          >
            Ativar
          </button>
        </div>
      )}

      <div className="px-4 pt-3 pb-8 space-y-2">
        {lista.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <Bell size={40} strokeWidth={1.25} className="mx-auto mb-3 text-gray-300" />
            <p className="text-sm">Sem notificações por enquanto.</p>
          </div>
        ) : (
          lista.map((n) => (
            <button
              key={n.id}
              onClick={() => handleClick(n)}
              className={`w-full text-left flex items-start gap-3 p-3.5 rounded-2xl border transition-colors active:opacity-80 ${
                n.lida ? "bg-white border-gray-100" : `${corMap[n.tipo] ?? "bg-gray-50"} border-transparent shadow-sm`
              }`}
            >
              {/* Ícone */}
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${n.lida ? "bg-gray-100" : "bg-white/70"}`}>
                {(() => { const Icon = iconeMap[n.tipo] ?? Bell; return <Icon size={20} strokeWidth={1.75} />; })()}
              </div>

              {/* Conteúdo */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-sm font-semibold ${n.lida ? "text-gray-700" : "text-gray-900"}`}>{n.titulo}</p>
                  {!n.lida && <span className="w-2 h-2 bg-brand-500 rounded-full shrink-0 mt-1" />}
                </div>
                <p className="text-xs text-gray-500 mt-0.5 leading-5">{n.corpo}</p>
                <p className="text-xs text-gray-400 mt-1">{tempoRelativo(n.criadoEm)}</p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
