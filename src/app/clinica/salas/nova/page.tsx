"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TopBar } from "@/components/nav";

const tipos = [
  ["CONSULTORIO", "Consultório"],
  ["OBSERVACAO", "Observação"],
  ["PROCEDIMENTOS", "Procedimentos"],
  ["SALA_CURATIVO", "Sala de curativo"],
  ["OUTRO", "Outro"],
] as const;

const equipamentos = [
  ["maca", "Maca"], ["estetoscopio", "Estetoscópio"],
  ["tensiometro", "Tensiómetro"], ["termometro", "Termómetro"],
  ["computador", "Computador"], ["materiaisBasicos", "Materiais básicos"],
  ["nebulizador", "Nebulizador"], ["oximetro", "Oxímetro"],
  ["glucometro", "Glucómetro"], ["desfibrilador", "Desfibrilador"],
] as const;

export default function NovaSalaClinica() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<(typeof tipos)[number][0]>("CONSULTORIO");
  const [preco, setPreco] = useState("");
  const [zona, setZona] = useState("");
  const [descricao, setDescricao] = useState("");
  const [equip, setEquip] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setErro("");
    try {
      const response = await fetch("/api/clinica/salas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: nome.trim(),
          tipo,
          precoPorHora: Number(preco),
          zona: zona.trim(),
          descricao: descricao.trim(),
          ...equip,
        }),
      });
      const result = await response.json() as { id?: string; error?: string };
      if (!response.ok || !result.id) {
        setErro(result.error ?? "Não foi possível publicar a sala.");
        return;
      }
      router.push(`/clinica/salas/${result.id}`);
    } catch {
      setErro("Erro de ligação. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lg:mx-auto lg:max-w-3xl">
      <TopBar titulo="Nova sala" back="/clinica/salas" />
      <form onSubmit={submit} className="mx-auto max-w-xl space-y-5 px-4 py-5">
        <div className="space-y-2">
          <label htmlFor="sala-nome" className="block text-sm font-semibold text-gray-700">Nome da sala</label>
          <input id="sala-nome" required minLength={2} maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm" />
        </div>
        <div className="space-y-2">
          <label htmlFor="sala-tipo" className="block text-sm font-semibold text-gray-700">Tipo</label>
          <select id="sala-tipo" value={tipo} onChange={(e) => setTipo(e.target.value as (typeof tipos)[number][0])} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm">
            {tipos.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor="sala-zona" className="block text-sm font-semibold text-gray-700">Localização / zona</label>
          <input id="sala-zona" required minLength={2} maxLength={100} value={zona} onChange={(e) => setZona(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm" />
        </div>
        <div className="space-y-2">
          <label htmlFor="sala-preco" className="block text-sm font-semibold text-gray-700">Preço por hora (AOA)</label>
          <input id="sala-preco" type="number" required min={500} max={5000000} step={1} value={preco} onChange={(e) => setPreco(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm" />
        </div>
        <fieldset className="rounded-2xl border border-gray-100 bg-white p-4">
          <legend className="px-2 text-sm font-semibold text-gray-700">Equipamentos disponíveis</legend>
          <div className="grid grid-cols-2 gap-3">
            {equipamentos.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={Boolean(equip[key])} onChange={(e) => setEquip((current) => ({ ...current, [key]: e.target.checked }))} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-2">
          <label htmlFor="sala-descricao" className="block text-sm font-semibold text-gray-700">Descrição (opcional)</label>
          <textarea id="sala-descricao" maxLength={2000} rows={4} value={descricao} onChange={(e) => setDescricao(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm" />
        </div>
        {erro && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{erro}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-2xl bg-[#0B3C74] py-4 text-sm font-bold text-white disabled:opacity-50">
          {loading ? "A publicar..." : "Publicar sala"}
        </button>
      </form>
    </div>
  );
}
