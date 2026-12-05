import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { createAuditLog } from "@/lib/audit-logger";

export const metadata: Metadata = {
  title: "Plantões de saúde em Angola | MedFreela",
  description: "Consulte plantões disponíveis para médicos, enfermeiros e técnicos de saúde em Angola. Veja especialidade, localização, data e valor por vaga.",
};

export const dynamic = "force-dynamic";

export default async function OportunidadesPage() {
  await createAuditLog("page_view_oportunidades", { entity: "funil" });
  const plantoes = await prisma.plantao.findMany({
    where: { estado: "ABERTO", dataInicio: { gte: new Date() } },
    select: {
      id: true, especialidade: true, tipoProfissional: true, dataInicio: true,
      dataFim: true, valorKwanzas: true, vagas: true, vagasPreenchidas: true,
      clinica: { select: { nome: true, cidade: true, provincia: true } },
      profissionalPublicador: { select: { nome: true, cidade: true, provincia: true } },
    },
    orderBy: { dataInicio: "asc" },
    take: 50,
  }).catch(() => []);

  return (
    <main className="mx-auto min-h-screen max-w-5xl bg-white px-4 py-8 lg:my-8 lg:rounded-3xl lg:px-8 lg:shadow-sm">
      <Link href="/" className="text-sm font-semibold text-[#0B3C74]">← Início</Link>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B3C74] lg:text-3xl">Plantões em Angola</h1>
          <p className="mt-2 max-w-xl text-sm text-gray-600">Vagas abertas com valor por profissional, data e instituição. Para candidatar-se, crie uma conta e conclua a verificação profissional.</p>
        </div>
        <Link href="/registar/profissional" className="rounded-xl bg-[#0B3C74] px-4 py-3 text-sm font-bold text-white">Criar conta profissional</Link>
      </div>
      {plantoes.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-gray-50 p-6 text-sm text-gray-600">Ainda não há plantões abertos. Consulte esta página novamente em breve.</p>
      ) : (
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {plantoes.map((plantao) => (
            <article key={plantao.id} className="rounded-2xl border border-gray-200 p-5">
              <h2 className="font-bold text-gray-900">{plantao.especialidade}</h2>
              <p className="mt-1 text-sm text-gray-600">{plantao.clinica?.nome ?? plantao.profissionalPublicador?.nome ?? "Publicador"} · {plantao.clinica?.cidade ?? plantao.profissionalPublicador?.cidade ?? "Local a confirmar"}, {plantao.clinica?.provincia ?? plantao.profissionalPublicador?.provincia ?? "Angola"}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-gray-500">Início</dt><dd className="font-semibold text-gray-900">{plantao.dataInicio.toLocaleString("pt-AO", { dateStyle: "medium", timeStyle: "short" })}</dd></div>
                <div><dt className="text-gray-500">Valor por vaga</dt><dd className="font-semibold text-[#0B3C74]">{plantao.valorKwanzas.toLocaleString("pt-AO")} AOA</dd></div>
                <div><dt className="text-gray-500">Profissional</dt><dd className="text-gray-900">{plantao.tipoProfissional.replaceAll("_", " ")}</dd></div>
                <div><dt className="text-gray-500">Vagas livres</dt><dd className="text-gray-900">{Math.max(0, plantao.vagas - plantao.vagasPreenchidas)}</dd></div>
              </dl>
              <div className="mt-5 flex gap-4 text-sm font-semibold">
                <Link href="/registar/profissional" className="text-[#0B3C74] underline">Candidatar-me</Link>
                <Link href="/login" className="text-gray-600 underline">Já tenho conta</Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
