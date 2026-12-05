"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Zap, Clock, CheckCircle, XCircle, ChevronRight, User, Building2, AlertTriangle, Search } from "lucide-react";

type Filtro = "TODOS" | "EXPRESS" | "NORMAL";

type DocumentoPendente = {
  id: string;
  tipo: string;
  estado: string;
  ficheiro: string;
};

type MedicoPendente = {
  id: string; nome: string; email: string; especialidade: string;
  numeroOrdem: string; tipoVerificacao: "EXPRESS" | "NORMAL"; criadoEm: string;
  documentos: DocumentoPendente[];
  rejeicaoMotivo: string;
};
type ClinicaPendente = {
  id: string; nome: string; email: string; morada: string; cidade: string; provincia: string; alvara: string; criadoEm: string;
  documentos: DocumentoPendente[];
  estadoVerificacao: string;
};

type RejeicaoRazao =
  | "DOCUMENTOS_ILEGIVEIS"
  | "NUMERO_INCONSISTENTE"
  | "DOCUMENTOS_EXPIRADOS"
  | "OUTRO";

const motivoLabels: Record<RejeicaoRazao, string> = {
  DOCUMENTOS_ILEGIVEIS: "Documentos ilegíveis ou incompletos",
  NUMERO_INCONSISTENTE: "Número de ordem profissional não confere",
  DOCUMENTOS_EXPIRADOS: "Documentos expirados ou inválidos",
  OUTRO: "Outro motivo",
};

function horasAtras(criadoEm: string): string {
  const diff = Date.now() - new Date(criadoEm).getTime();
  const horas = Math.floor(diff / 3600000);
  if (horas < 1) return "há menos de 1 hora";
  if (horas < 24) return `há ${horas} hora${horas === 1 ? "" : "s"}`;
  const dias = Math.floor(horas / 24);
  return `há ${dias} dia${dias === 1 ? "" : "s"}`;
}

function BadgeVerificacao({ express }: { express?: boolean }) {
  if (express) {
    return (
      <span className="inline-flex items-center gap-1 bg-teal-100 text-teal-700 text-xs font-bold px-2 py-0.5 rounded-full">
        <Zap size={10} strokeWidth={2.5} /> EXPRESS 48h
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 text-xs font-semibold px-2 py-0.5 rounded-full">
      <Clock size={10} strokeWidth={2} /> NORMAL 7 dias
    </span>
  );
}

function CardPendente({
  nome,
  subtitulo,
  numero,
  email,
  criadoEm,
  express,
  tipo,
  documentos,
  rejeicaoMotivo,
  selectedRazao,
  customRazao,
  onSelectRazao,
  onCustomRazaoChange,
  onAprovar,
  onRejeitar,
}: {
  nome: string;
  subtitulo: string;
  numero: string;
  email: string;
  criadoEm: string;
  express?: boolean;
  tipo: "profissional" | "clinica";
  documentos?: DocumentoPendente[];
  rejeicaoMotivo?: string;
  selectedRazao?: RejeicaoRazao;
  customRazao?: string;
  onSelectRazao?: (valor: RejeicaoRazao) => void;
  onCustomRazaoChange?: (valor: string) => void;
  onAprovar: () => void;
  onRejeitar: () => void;
}) {
  const [expandido, setExpandido] = useState(false);

  return (
    <div className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all ${express ? "border-teal-200" : "border-gray-100"}`}>
      <button
        className="w-full px-4 py-4 flex items-center gap-3 text-left"
        onClick={() => setExpandido((v) => !v)}
      >
        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${tipo === "profissional" ? "bg-blue-50" : "bg-green-50"}`}>
          {tipo === "profissional"
            ? <User size={18} strokeWidth={1.75} className="text-[#0B3C74]" />
            : <Building2 size={18} strokeWidth={1.75} className="text-[#00A99D]" />
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-gray-900 truncate">{nome}</p>
          <p className="text-xs text-gray-400">{subtitulo} · {horasAtras(criadoEm)}</p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <BadgeVerificacao express={express} />
          <ChevronRight size={14} strokeWidth={1.75} className={`text-gray-400 transition-transform ${expandido ? "rotate-90" : ""}`} />
        </div>
      </button>

      {expandido && (
        <div className="px-4 pb-4 border-t border-gray-50 pt-3 space-y-3">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">E-mail</span>
              <span className="text-gray-900 font-medium">{email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Nº Registo</span>
              <span className="text-gray-900 font-mono text-xs">{numero}</span>
            </div>
          </div>

          {documentos && documentos.length > 0 && (
            <div className="space-y-3 text-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">Documentos submetidos</div>
              <div className="space-y-2">
                {documentos.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-xs text-gray-700 truncate">{doc.tipo.replaceAll("_", " ")}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {doc.ficheiro && (
                        <a
                          href={tipo === "profissional"
                            ? `/api/admin/medicos/documentos/${doc.id}`
                            : `/api/admin/clinicas/documentos/${doc.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 text-xs font-semibold underline"
                        >
                          Ver
                        </a>
                      )}
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        doc.estado === "APROVADO" ? "bg-green-100 text-green-700" :
                        doc.estado === "PENDENTE" ? "bg-yellow-100 text-yellow-700" :
                        "bg-red-100 text-red-700"
                      }`}>
                        {doc.estado}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {documentos && documentos.length === 0 && (
            <p className="text-xs text-gray-400">Nenhum documento submetido</p>
          )}

          <div className="bg-blue-50 rounded-xl px-3 py-2.5 text-xs text-blue-600 flex items-start gap-2">
            <AlertTriangle size={13} strokeWidth={2} className="shrink-0 mt-0.5" />
            <span>Verifique os documentos submetidos antes de aprovar.</span>
          </div>

          {(tipo === "profissional" || tipo === "clinica") && (
            <div className="space-y-3">
              <label className="text-xs font-semibold text-gray-600">Motivo da rejeição</label>
              <select
                value={selectedRazao ?? "DOCUMENTOS_ILEGIVEIS"}
                onChange={(event) => onSelectRazao?.(event.target.value as RejeicaoRazao)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#0B3C74]"
              >
                {Object.entries(motivoLabels).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>

              {selectedRazao === "OUTRO" && (
                <textarea
                  value={customRazao ?? ""}
                  onChange={(event) => onCustomRazaoChange?.(event.target.value)}
                  placeholder="Detalhe o motivo de rejeição"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#0B3C74] resize-none"
                  rows={3}
                />
              )}

              {rejeicaoMotivo && (
                <div className="rounded-2xl border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">
                  Motivo anterior: {rejeicaoMotivo}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={onRejeitar}
              className="flex-1 flex items-center justify-center gap-1.5 border border-red-200 text-red-600 text-sm font-semibold py-2.5 rounded-xl"
            >
              <XCircle size={15} strokeWidth={1.75} /> Rejeitar
            </button>
            <button
              onClick={onAprovar}
              className="flex-1 flex items-center justify-center gap-1.5 bg-[#00A99D] text-white text-sm font-semibold py-2.5 rounded-xl"
            >
              <CheckCircle size={15} strokeWidth={1.75} /> Aprovar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminVerificacaoPage() {
  const [filtro, setFiltro] = useState<Filtro>("TODOS");
  const [pesquisa, setPesquisa] = useState("");
  const [medicos, setMedicos] = useState<MedicoPendente[]>([]);
  const [clinicas, setClinicas] = useState<ClinicaPendente[]>([]);
  const [loading, setLoading] = useState(true);
  const [selecaoRazao, setSelecaoRazao] = useState<Record<string, RejeicaoRazao>>({});
  const [textoRazao, setTextoRazao] = useState<Record<string, string>>({});

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/medicos", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/admin/clinicas", { credentials: "include" }).then((r) => r.json()),
    ])
      .then(([ms, cs]) => {
        if (Array.isArray(ms)) setMedicos(ms.filter((m: { estadoVerificacao: string }) => m.estadoVerificacao === "PENDENTE"));
        if (Array.isArray(cs)) setClinicas(cs.filter((c: { estadoVerificacao: string }) => c.estadoVerificacao === "EM_ANALISE"));
      })
      .catch((err) => {
        console.error(err);
      })
      .finally(() => setLoading(false));
  }, []);

  const getMotivoRejeicao = (id: string) => {
    const escolha = selecaoRazao[id] ?? "DOCUMENTOS_ILEGIVEIS";
    if (escolha === "OUTRO") {
      return textoRazao[id] || motivoLabels.OUTRO;
    }
    return motivoLabels[escolha];
  };

  const aprovarMedico = async (id: string) => {
    await fetch(`/api/admin/medicos/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "APROVAR" }) });
    setMedicos((prev) => prev.filter((m) => m.id !== id));
  };
  const rejeitarMedico = async (id: string) => {
    const motivo = getMotivoRejeicao(id);
    await fetch(`/api/admin/medicos/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "REJEITAR", motivo }) });
    setMedicos((prev) => prev.filter((m) => m.id !== id));
  };
  const aprovarClinica = async (id: string) => {
    await fetch(`/api/admin/clinicas/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "APROVAR" }) });
    setClinicas((prev) => prev.filter((c) => c.id !== id));
  };
  const rejeitarClinica = async (id: string) => {
    const motivo = getMotivoRejeicao(id);
    await fetch(`/api/admin/clinicas/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "REJEITAR", motivo }) });
    setClinicas((prev) => prev.filter((c) => c.id !== id));
  };

  const medicosPendentes = medicos;
  const clinicasPendentes = clinicas;

  const q = pesquisa.toLowerCase();
  const filtrarMedicos = (lista: MedicoPendente[]) => {
    let r = lista;
    if (filtro === "EXPRESS") r = r.filter((m) => m.tipoVerificacao === "EXPRESS");
    if (filtro === "NORMAL")  r = r.filter((m) => m.tipoVerificacao !== "EXPRESS");
    if (q) r = r.filter((m) => m.nome.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || m.especialidade.toLowerCase().includes(q));
    return r;
  };
  const filtrarClinicas = (lista: ClinicaPendente[]) => {
    if (filtro === "EXPRESS") return [];
    if (q) return lista.filter((c) => c.nome.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
    return lista;
  };

  const expressCount = medicosPendentes.filter((m) => m.tipoVerificacao === "EXPRESS").length;
  const totalPendentes = medicosPendentes.length + clinicasPendentes.length;

  if (loading) return (
    <div className="flex justify-center pt-16">
      <div className="w-8 h-8 border-2 border-[#0B3C74] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f8fa] lg:mx-auto lg:max-w-5xl">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#0B3C74] to-[#00A99D] px-5 pt-10 pb-6">
        <div className="flex items-center gap-3 mb-2">
          <Link href="/admin" className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white">
            <ChevronLeft size={20} strokeWidth={1.75} />
          </Link>
          <h1 className="text-white font-bold text-lg">Verificação de Credenciais</h1>
        </div>
        <p className="text-blue-200 text-sm">{totalPendentes} pendente{totalPendentes !== 1 ? "s" : ""} · {expressCount} express ⚡</p>
      </div>

      <div className="px-4 py-5 space-y-5">
        {/* Filtros */}
        <div className="flex gap-2 mb-0">
          {(["TODOS", "EXPRESS", "NORMAL"] as Filtro[]).map((f) => (
            <button
              key={f}
              onClick={() => setFiltro(f)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                filtro === f
                  ? "bg-[#0B3C74] text-white"
                  : "bg-white border border-gray-200 text-gray-600"
              }`}
            >
              {f === "EXPRESS" && <Zap size={11} strokeWidth={2.5} />}
              {f === "NORMAL" && <Clock size={11} strokeWidth={2} />}
              {f}
            </button>
          ))}
        </div>

        {/* Pesquisa */}
        <div className="relative">
          <Search size={15} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="search"
            placeholder="Pesquisar por nome, e-mail ou especialidade…"
            value={pesquisa}
            onChange={(e) => setPesquisa(e.target.value)}
            className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B3C74]/20 bg-white"
          />
        </div>

        {/* Express */}
        {filtro !== "NORMAL" && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Zap size={15} strokeWidth={2.5} className="text-[#00A99D]" />
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                Express (48h) — {filtrarMedicos(medicosPendentes).filter((m) => m.tipoVerificacao === "EXPRESS").length} pendentes
              </h2>
            </div>
            <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
              {filtrarMedicos(medicosPendentes)
                .filter((m) => m.tipoVerificacao === "EXPRESS")
                .map((m) => (
                  <CardPendente
                    key={m.id}
                    nome={m.nome}
                    subtitulo={m.especialidade}
                    numero={m.numeroOrdem}
                    email={m.email}
                    criadoEm={m.criadoEm}
                    express
                    tipo="profissional"
                    documentos={m.documentos}
                    rejeicaoMotivo={m.rejeicaoMotivo}
                    selectedRazao={selecaoRazao[m.id]}
                    customRazao={textoRazao[m.id]}
                    onSelectRazao={(valor) => setSelecaoRazao((prev) => ({ ...prev, [m.id]: valor }))}
                    onCustomRazaoChange={(valor) => setTextoRazao((prev) => ({ ...prev, [m.id]: valor }))}
                    onAprovar={() => aprovarMedico(m.id)}
                    onRejeitar={() => rejeitarMedico(m.id)}
                  />
                ))}
              {filtrarMedicos(medicosPendentes).filter((m) => m.tipoVerificacao === "EXPRESS").length === 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 px-4 py-6 text-center lg:col-span-2">
                  <p className="text-gray-400 text-sm">Nenhuma verificação express pendente ✓</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Normal */}
        {filtro !== "EXPRESS" && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Clock size={15} strokeWidth={2} className="text-gray-500" />
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                Normal (7 dias) — {
                  filtrarMedicos(medicosPendentes).filter((m) => m.tipoVerificacao !== "EXPRESS").length +
                  filtrarClinicas(clinicasPendentes).length
                } pendentes
              </h2>
            </div>
            <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
              {filtrarMedicos(medicosPendentes)
                .filter((m) => m.tipoVerificacao !== "EXPRESS")
                .map((m) => (
                  <CardPendente
                    key={m.id}
                    nome={m.nome}
                    subtitulo={m.especialidade}
                    numero={m.numeroOrdem}
                    email={m.email}
                    criadoEm={m.criadoEm}
                    tipo="profissional"
                    documentos={m.documentos}
                    rejeicaoMotivo={m.rejeicaoMotivo}
                    selectedRazao={selecaoRazao[m.id]}
                    customRazao={textoRazao[m.id]}
                    onSelectRazao={(valor) => setSelecaoRazao((prev) => ({ ...prev, [m.id]: valor }))}
                    onCustomRazaoChange={(valor) => setTextoRazao((prev) => ({ ...prev, [m.id]: valor }))}
                    onAprovar={() => aprovarMedico(m.id)}
                    onRejeitar={() => rejeitarMedico(m.id)}
                  />
                ))}
              {filtrarClinicas(clinicasPendentes).map((c) => (
                <CardPendente
                  key={c.id}
                  nome={c.nome}
                  subtitulo={`Clínica · ${c.morada || [c.cidade, c.provincia].filter(Boolean).join(", ") || "Angola"}`}
                  numero={c.alvara || "—"}
                  email={c.email}
                  criadoEm={c.criadoEm}
                  tipo="clinica"
                  documentos={c.documentos}
                  selectedRazao={selecaoRazao[c.id]}
                  customRazao={textoRazao[c.id]}
                  onSelectRazao={(valor) => setSelecaoRazao((prev) => ({ ...prev, [c.id]: valor }))}
                  onCustomRazaoChange={(valor) => setTextoRazao((prev) => ({ ...prev, [c.id]: valor }))}
                  onAprovar={() => aprovarClinica(c.id)}
                  onRejeitar={() => rejeitarClinica(c.id)}
                />
              ))}
              {filtrarMedicos(medicosPendentes).filter((m) => m.tipoVerificacao !== "EXPRESS").length === 0 &&
               filtrarClinicas(clinicasPendentes).length === 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 px-4 py-6 text-center">
                  <p className="text-gray-400 text-sm">Nenhuma verificação normal pendente ✓</p>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
