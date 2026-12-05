"use client";

import { useActionState, useState } from "react";
import { registerProfissionalAction, RegisterState } from "@/app/actions/register";
import Link from "next/link";
import { Eye, EyeOff, AlertTriangle, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { ESPECIALIDADES_MEDICAS, ESPECIALIDADES_ENFERMAGEM } from "@/lib/especialidades";
import { validarDocumentoIdentificacao } from "@/lib/validacao-angola";

const especialidadesPorTipo: Record<string, readonly string[]> = {
  MEDICO: ESPECIALIDADES_MEDICAS,
  ENFERMEIRO: ESPECIALIDADES_ENFERMAGEM,
  TECNICO_SAUDE: ESPECIALIDADES_MEDICAS,
};

const zonasLuanda = [
  "Centralidade Horizonte", "Talatona", "Miramar", "Alvalade", "Kilamba",
  "Maianga", "Ingombota", "Sambizanga", "Rangel", "Cazenga", "Viana", "Cacuaco",
];

const tipos = [
  { key: "MEDICO", label: "Médico(a)" },
  { key: "ENFERMEIRO", label: "Enfermeiro(a)" },
  { key: "TECNICO_SAUDE", label: "Técnico de Saúde" },
];

export default function RegistarProfissionalPage() {
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    nome: "",
    tipo: "MEDICO",
    especialidade: "",
    zonaLuanda: "",
    numeroSinome: "",
    numeroBi: "",
    email: "",
    password: "",
  });

  const [state, formAction, pending] = useActionState<RegisterState, FormData>(
    registerProfissionalAction,
    null
  );

  const set = (key: string, val: string) => setForm((f) => ({ ...f, [key]: val }));

  const step1Valid = form.nome.trim().length >= 2 && form.especialidade;
  const step2Valid = form.email.includes("@") && form.password.length >= 8;

  return (
    <div className="min-h-screen bg-[#f7f8fa] lg:mx-auto lg:my-8 lg:min-h-0 lg:max-w-2xl lg:overflow-hidden lg:rounded-3xl lg:shadow-sm">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#0B3C74] to-[#00A99D] px-5 pt-10 pb-6">
        <div className="flex items-center gap-3 mb-4">
          <Link href="/registar" className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white">
            <ChevronLeft size={20} strokeWidth={1.75} />
          </Link>
          <h1 className="text-white font-bold text-lg">Criar conta — Profissional</h1>
        </div>
        {/* Progress */}
        <div className="flex gap-1.5">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${s <= step ? "bg-white" : "bg-white/30"}`} />
          ))}
        </div>
        <p className="text-blue-200 text-xs mt-2">Passo {step} de 3</p>
      </div>

      <form action={formAction}>
        <input type="hidden" name="nome" value={form.nome} />
        <input type="hidden" name="tipo" value={form.tipo} />
        <input type="hidden" name="especialidade" value={form.especialidade} />
        <input type="hidden" name="zonaLuanda" value={form.zonaLuanda} />
        <input type="hidden" name="numeroSinome" value={form.numeroSinome} />
        <input type="hidden" name="numeroBi" value={form.numeroBi} />
        <input type="hidden" name="email" value={form.email} />
        <input type="hidden" name="password" value={form.password} />

        <div className="px-4 py-6 space-y-4">

          {/* PASSO 1 — Dados profissionais */}
          {step === 1 && (
            <>
              <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
                <h2 className="font-bold text-gray-900 text-sm">Dados Profissionais</h2>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                    Nome completo *
                  </label>
                  <input
                    type="text"
                    value={form.nome}
                    onChange={(e) => set("nome", e.target.value)}
                    placeholder="Dr. João Silva"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#0B3C74] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                    Tipo de profissional *
                  </label>
                  <div className="flex flex-col gap-2">
                    {tipos.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => set("tipo", t.key)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium transition-colors text-left ${
                          form.tipo === t.key
                            ? "border-[#0B3C74] bg-blue-50 text-[#0B3C74]"
                            : "border-gray-200 text-gray-700"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${form.tipo === t.key ? "border-[#0B3C74] bg-[#0B3C74]" : "border-gray-300"}`}>
                          {form.tipo === t.key && <Check size={11} strokeWidth={3} className="text-white" />}
                        </div>
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                    Especialidade *
                  </label>
                  <select
                    value={form.especialidade}
                    onChange={(e) => set("especialidade", e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#0B3C74] bg-white transition-colors"
                  >
                    <option value="">Seleccione...</option>
                    {(especialidadesPorTipo[form.tipo] ?? ESPECIALIDADES_MEDICAS).map((e) => (
                      <option key={e} value={e}>{e}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                    Zona em Luanda
                  </label>
                  <select
                    value={form.zonaLuanda}
                    onChange={(e) => set("zonaLuanda", e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#0B3C74] bg-white transition-colors"
                  >
                    <option value="">Seleccione a sua zona (opcional)</option>
                    {zonasLuanda.map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-400 mt-1">Usada para sugerir plantões perto de si</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!step1Valid}
                className="w-full bg-[#0B3C74] disabled:opacity-40 text-white font-bold py-4 rounded-2xl text-sm flex items-center justify-center gap-2"
              >
                Continuar <ChevronRight size={16} strokeWidth={2} />
              </button>
            </>
          )}

          {/* PASSO 2 — Carteira Profissional */}
          {step === 2 && (
            <>
              <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
                <h2 className="font-bold text-gray-900 text-sm">Carteira Profissional</h2>
                <p className="text-xs text-gray-400 leading-5">
                  O número da carteira é necessário para verificação. Pode submeter os documentos depois de criar a conta.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                    Nº da Carteira Profissional
                  </label>
                  <input
                    type="text"
                    value={form.numeroSinome}
                    onChange={(e) => set("numeroSinome", e.target.value)}
                    placeholder="ex: 2025-MG-0234"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#0B3C74] transition-colors"
                  />
                  <p className="text-xs text-gray-400 mt-1">Opcional — pode adicionar depois</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                    Bilhete de Identidade / Passaporte
                  </label>
                  <input
                    type="text"
                    value={form.numeroBi}
                    onChange={(e) => set("numeroBi", e.target.value.toUpperCase())}
                    placeholder="ex: 001234567LA2"
                    className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors ${
                      form.numeroBi && !validarDocumentoIdentificacao(form.numeroBi).valido
                        ? "border-red-300 focus:border-red-400"
                        : "border-gray-200 focus:border-[#0B3C74]"
                    }`}
                  />
                  {form.numeroBi && !validarDocumentoIdentificacao(form.numeroBi).valido && (
                    <p className="text-xs text-red-500 mt-1">
                      {validarDocumentoIdentificacao(form.numeroBi).erro}
                    </p>
                  )}
                  {form.numeroBi && validarDocumentoIdentificacao(form.numeroBi).valido && (
                    <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                      <Check size={11} strokeWidth={2.5} /> {validarDocumentoIdentificacao(form.numeroBi).tipo} válido
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">Opcional — necessário para verificação</p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 border border-gray-200 text-gray-700 font-bold py-4 rounded-2xl text-sm"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 bg-[#0B3C74] text-white font-bold py-4 rounded-2xl text-sm flex items-center justify-center gap-2"
                >
                  Continuar <ChevronRight size={16} strokeWidth={2} />
                </button>
              </div>
            </>
          )}

          {/* PASSO 3 — Acesso */}
          {step === 3 && (
            <>
              <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
                <h2 className="font-bold text-gray-900 text-sm">Dados de Acesso</h2>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                    E-mail *
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    placeholder="o-seu@email.com"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#0B3C74] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
                    Palavra-passe *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) => set("password", e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      className="w-full border border-gray-200 rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:border-[#0B3C74] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff size={16} strokeWidth={1.75} /> : <Eye size={16} strokeWidth={1.75} />}
                    </button>
                  </div>
                  {form.password.length > 0 && form.password.length < 8 && (
                    <p className="text-xs text-red-500 mt-1">Mínimo 8 caracteres</p>
                  )}
                </div>
              </div>

              {state?.error && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600 flex items-center gap-2">
                  <AlertTriangle size={15} strokeWidth={2} />
                  <span>{state.error}</span>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex-1 border border-gray-200 text-gray-700 font-bold py-4 rounded-2xl text-sm"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={pending || !step2Valid}
                  className="flex-1 bg-[#0B3C74] disabled:opacity-40 text-white font-bold py-4 rounded-2xl text-sm flex items-center justify-center gap-2"
                >
                  {pending ? (
                    <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> A criar...</>
                  ) : (
                    <>Criar conta <ChevronRight size={16} strokeWidth={2} /></>
                  )}
                </button>
              </div>
            </>
          )}

          <p className="text-center text-gray-400 text-xs">
            Ao criar conta aceita os nossos{" "}
            <a href="/legal/termos" target="_blank" className="text-[#0B3C74] underline underline-offset-2">Termos de Serviço</a>
            {" "}e{" "}
            <a href="/legal/privacidade" target="_blank" className="text-[#0B3C74] underline underline-offset-2">Política de Privacidade</a>.
          </p>
        </div>
      </form>
    </div>
  );
}
