"use client";
import { useState } from "react";
import { TopBar } from "@/components/nav";
import { useRouter } from "next/navigation";
import { Info, ChevronRight, ChevronLeft, CheckSquare, Square, Calendar, Users, Check } from "lucide-react";
import {
  MetodoPagamentoSelector,
  TransferenciaBancariaInfo,
  SimulatedPaymentGateway,
  type MetodoPagamento,
} from "@/components/payment-gateway";
import { ESPECIALIDADES_MEDICAS, ESPECIALIDADES_ENFERMAGEM } from "@/lib/especialidades";

const especialidadesPorTipo: Record<string, readonly string[]> = {
  MEDICO: ESPECIALIDADES_MEDICAS,
  ENFERMEIRO: ESPECIALIDADES_ENFERMAGEM,
  TECNICO_SAUDE: ESPECIALIDADES_MEDICAS,
};

const tiposProfissional = [
  { value: "MEDICO", label: "Médico" },
  { value: "ENFERMEIRO", label: "Enfermeiro" },
  { value: "TECNICO_SAUDE", label: "Técnico de Saúde" },
  { value: "OUTRO", label: "Outro" },
];

const equipamentosOpcoes = [
  { key: "maca", label: "Maca de exame" },
  { key: "estetoscopio", label: "Estetoscópio" },
  { key: "tensiometro", label: "Tensiômetro" },
  { key: "termometro", label: "Termómetro" },
  { key: "computador", label: "Computador / Sistema" },
  { key: "materiaisBasicos", label: "Materiais básicos" },
  { key: "nebulizador", label: "Nebulizador" },
  { key: "oximetro", label: "Oxímetro de pulso" },
  { key: "glucometro", label: "Glucómetro" },
  { key: "desfibrilador", label: "Desfibrilador" },
];

type PagamentoInfo = { pagamentoId: string; valorKwanzas: number; metodo: MetodoPagamento };

export default function PublicarPlantao() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [metodo, setMetodo] = useState<MetodoPagamento>("TRANSFERENCIA_BANCARIA");
  const [pagamentoInfo, setPagamentoInfo] = useState<PagamentoInfo | null>(null);
  const [pagamentoConcluido, setPagamentoConcluido] = useState(false);

  const [form, setForm] = useState({
    tipoProfissional: "MEDICO",
    especialidade: "",
    dataInicio: "",
    horaInicio: "08:00",
    dataFim: "",
    horaFim: "20:00",
    valor: "",
    vagas: 1,
  });

  const [equipamentos, setEquipamentos] = useState<Record<string, boolean>>({
    maca: true, estetoscopio: true, tensiometro: true,
    termometro: true, computador: true, materiaisBasicos: true,
    nebulizador: false, oximetro: false, glucometro: false, desfibrilador: false,
  });

  const toggleEquip = (key: string) =>
    setEquipamentos((prev) => ({ ...prev, [key]: !prev[key] }));

  async function publicar() {
    setLoading(true);
    setErro("");
    try {
      const dataInicio = new Date(`${form.dataInicio}T${form.horaInicio}:00`).toISOString();
      const dataFim    = new Date(`${form.dataFim}T${form.horaFim}:00`).toISOString();
      const res = await fetch("/api/clinica/plantoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipoProfissional: form.tipoProfissional,
          especialidade: form.especialidade,
          dataInicio, dataFim,
          valorKwanzas: form.valor,
          vagas: form.vagas,
          descricao: "",
          equipamentos,
          metodo,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setErro(d.error ?? "Erro ao publicar");
        return;
      }
      const data = await res.json();
      setPagamentoInfo({ pagamentoId: data.pagamentoId, valorKwanzas: data.valorKwanzas, metodo: data.metodo ?? metodo });
    } catch {
      setErro("Erro de rede. Tenta novamente.");
    } finally {
      setLoading(false);
    }
  }

  // Ecrã pós-pagamento simulado com sucesso
  if (pagamentoConcluido) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f7f8fa] px-6 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
          <Check size={40} strokeWidth={1.5} className="text-green-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Plantão publicado!</h2>
        <p className="text-gray-500 mt-2 text-sm leading-6">
          O pagamento foi confirmado e os médicos podem agora candidatar-se.
        </p>
        <button
          onClick={() => router.push("/clinica/plantoes")}
          className="mt-6 bg-[#0B3C74] text-white font-bold px-8 py-3 rounded-2xl"
        >
          Ver plantões publicados
        </button>
        {pagamentoInfo && (
          <a href={`/recibo/${pagamentoInfo.pagamentoId}`} className="mt-3 text-sm text-[#0B3C74] font-semibold underline">
            Ver comprovativo de pagamento
          </a>
        )}
      </div>
    );
  }

  // Ecrã de pagamento (pós-criação do plantão)
  if (pagamentoInfo) {
    return (
      <div>
        <TopBar titulo="Pagamento do Plantão" back="/clinica/publicar" />
        <div className="px-4 py-5 space-y-4">
          {pagamentoInfo.metodo === "TRANSFERENCIA_BANCARIA" ? (
            <TransferenciaBancariaInfo
              pagamentoId={pagamentoInfo.pagamentoId}
              valor={pagamentoInfo.valorKwanzas}
              onVerPlantoes={() => router.push("/clinica/plantoes")}
            />
          ) : (
            <>
              <SimulatedPaymentGateway
                pagamentoId={pagamentoInfo.pagamentoId}
                metodo={pagamentoInfo.metodo as "MULTICAIXA_EXPRESS" | "TPA"}
                valor={pagamentoInfo.valorKwanzas}
                onSucesso={() => setPagamentoConcluido(true)}
                onErro={() => {}}
              />
              {!pagamentoConcluido && (
                <button
                  onClick={() => router.push("/clinica/plantoes")}
                  className="w-full text-gray-400 text-sm py-2 text-center"
                >
                  Pagar mais tarde (transferência bancária)
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="lg:mx-auto lg:max-w-3xl">
      <TopBar titulo="Publicar Plantão" back="/clinica" />

      {/* Progress */}
      <div className="px-4 pt-3">
        <div className="flex gap-1.5">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${s <= step ? "bg-[#0B3C74]" : "bg-gray-200"}`}
            />
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-1.5">Passo {step} de 3</p>
      </div>

      {/* Step 1 — Informações */}
      {step === 1 && (
        <div className="px-4 pt-5 space-y-4">
          <h2 className="font-bold text-gray-900">Informações do Plantão</h2>

          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1.5 block">Tipo de Profissional *</label>
            <select
              value={form.tipoProfissional}
              onChange={(e) => setForm({ ...form, tipoProfissional: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm bg-white focus:outline-none focus:border-[#0B3C74]"
            >
              {tiposProfissional.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1.5 block">Especialidade *</label>
            <select
              value={form.especialidade}
              onChange={(e) => setForm({ ...form, especialidade: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm bg-white focus:outline-none focus:border-[#0B3C74]"
            >
              <option value="">Selecionar especialidade...</option>
              {(especialidadesPorTipo[form.tipoProfissional] ?? ESPECIALIDADES_MEDICAS).map((e) => <option key={e}>{e}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1.5 block">Data início *</label>
              <input type="date" value={form.dataInicio}
                onChange={(e) => setForm({ ...form, dataInicio: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-[#0B3C74]" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1.5 block">Hora início *</label>
              <input type="time" value={form.horaInicio}
                onChange={(e) => setForm({ ...form, horaInicio: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-[#0B3C74]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1.5 block">Data fim *</label>
              <input type="date" value={form.dataFim}
                onChange={(e) => setForm({ ...form, dataFim: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-[#0B3C74]" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1.5 block">Hora fim *</label>
              <input type="time" value={form.horaFim}
                onChange={(e) => setForm({ ...form, horaFim: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-[#0B3C74]" />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1.5 block">Valor (AOA) *</label>
            <input type="number" placeholder="Ex: 15000" value={form.valor}
              onChange={(e) => setForm({ ...form, valor: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-[#0B3C74]" />
            <p className="text-xs text-gray-400 mt-1">O médico receberá 90% deste valor após comissão de 10%</p>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1.5 block">Número de vagas</label>
            <div className="flex items-center gap-3">
              <button onClick={() => setForm({ ...form, vagas: Math.max(1, form.vagas - 1) })}
                className="w-9 h-9 rounded-xl bg-gray-100 font-bold text-lg">−</button>
              <span className="font-bold text-lg text-gray-900 w-6 text-center">{form.vagas}</span>
              <button onClick={() => setForm({ ...form, vagas: Math.min(10, form.vagas + 1) })}
                className="w-9 h-9 rounded-xl bg-gray-100 font-bold text-lg">+</button>
            </div>
          </div>

          <button
            onClick={() => setStep(2)}
            disabled={!form.especialidade || !form.dataInicio || !form.valor}
            className="w-full bg-[#0B3C74] disabled:opacity-40 text-white font-bold py-4 rounded-2xl mt-2 inline-flex items-center justify-center gap-1"
          >
            PRÓXIMO <ChevronRight size={16} strokeWidth={2} />
          </button>
        </div>
      )}

      {/* Step 2 — Equipamentos */}
      {step === 2 && (
        <div className="px-4 pt-5 space-y-4">
          <h2 className="font-bold text-gray-900">Equipamentos Disponíveis</h2>
          <p className="text-sm text-gray-500">Indique o que está disponível na sala.</p>
          <div className="space-y-2">
            {equipamentosOpcoes.map((e) => (
              <button
                key={e.key}
                onClick={() => toggleEquip(e.key)}
                className={`w-full flex items-center gap-3 p-3.5 rounded-xl border transition-colors text-left ${
                  equipamentos[e.key]
                    ? "bg-green-50 border-green-200 text-green-800"
                    : "bg-white border-gray-200 text-gray-500"
                }`}
              >
                <span>{equipamentos[e.key] ? <CheckSquare size={18} strokeWidth={2} /> : <Square size={18} strokeWidth={2} />}</span>
                <span className="text-sm font-medium">{e.label}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={() => setStep(1)} className="flex-1 border border-gray-200 text-gray-600 font-semibold py-3.5 rounded-2xl text-sm inline-flex items-center justify-center gap-1">
              <ChevronLeft size={16} strokeWidth={2} /> Voltar
            </button>
            <button onClick={() => setStep(3)} className="flex-1 bg-[#0B3C74] text-white font-bold py-3.5 rounded-2xl text-sm inline-flex items-center justify-center gap-1">
              PRÓXIMO <ChevronRight size={16} strokeWidth={2} />
            </button>
          </div>
        </div>
      )}

      {/* Step 3 — Preview + método de pagamento */}
      {step === 3 && (
        <div className="px-4 pt-5 pb-8 space-y-4">
          <h2 className="font-bold text-gray-900">Revisão e Pagamento</h2>

          {/* Resumo */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-2 text-sm">
            <p className="font-bold text-gray-900 text-base">{form.especialidade}</p>
            <p className="text-xs text-gray-500 uppercase tracking-wide">{tiposProfissional.find(t => t.value === form.tipoProfissional)?.label}</p>
            <p className="text-gray-600 inline-flex items-center gap-1"><Calendar size={14} strokeWidth={1.75} /> {form.dataInicio} · {form.horaInicio} – {form.horaFim}</p>
            <p className="text-[#0B3C74] font-bold text-lg">{parseInt(form.valor || "0").toLocaleString()} AOA</p>
            <p className="text-gray-500 inline-flex items-center gap-1"><Users size={14} strokeWidth={1.75} /> {form.vagas} vaga(s)</p>
            <div className="border-t border-gray-100 pt-3">
              <div className="flex flex-wrap gap-1.5">
                {equipamentosOpcoes.filter((e) => equipamentos[e.key]).map((e) => (
                  <span key={e.key} className="bg-green-50 text-green-700 text-xs px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                    <Check size={12} strokeWidth={2} /> {e.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-700 flex items-start gap-2">
            <Info size={14} strokeWidth={2} className="shrink-0 mt-0.5" />
            A plataforma retém <strong>10% de comissão</strong>. O médico receberá <strong>{Math.round(parseInt(form.valor || "0") * 0.90).toLocaleString()} AOA</strong> líquido.
          </div>

          {/* Selector de método */}
          <MetodoPagamentoSelector value={metodo} onChange={setMetodo} />

          {erro && <p className="text-red-500 text-sm text-center">{erro}</p>}

          <div className="flex gap-2">
            <button onClick={() => setStep(2)} className="flex-1 border border-gray-200 text-gray-600 font-semibold py-3.5 rounded-2xl text-sm inline-flex items-center justify-center gap-1">
              <ChevronLeft size={16} strokeWidth={2} /> Voltar
            </button>
            <button
              onClick={publicar}
              disabled={loading}
              className="flex-1 bg-[#00A99D] disabled:opacity-60 text-white font-bold py-3.5 rounded-2xl text-sm"
            >
              {loading ? "A criar…" : "CONTINUAR PARA PAGAMENTO"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
