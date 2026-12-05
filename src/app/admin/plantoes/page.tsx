import { prisma } from "@/lib/db";
import { requireAdminAccess } from "@/lib/api-auth";

const estados = [
  "AGUARDANDO_PAGAMENTO",
  "ABERTO",
  "FECHADO",
  "EM_ANDAMENTO",
  "CONCLUIDO",
  "CANCELADO",
] as const;

type Estado = (typeof estados)[number];

const labels: Record<Estado, string> = {
  AGUARDANDO_PAGAMENTO: "Aguarda pagamento",
  ABERTO: "Aberto",
  FECHADO: "Fechado",
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

const dataFormat = new Intl.DateTimeFormat("pt-AO", { dateStyle: "medium", timeStyle: "short" });
const moneyFormat = new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA", maximumFractionDigits: 0 });

export default async function AdminPlantoes({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; busca?: string }>;
}) {
  const auth = await requireAdminAccess("plantoes", "read");
  if (auth instanceof Response) {
    return <p className="p-6 text-sm text-red-700">Sem permissão para consultar plantões.</p>;
  }

  const params = await searchParams;
  const estado = estados.find((item) => item === params.estado) ?? null;
  const busca = typeof params.busca === "string" ? params.busca.trim().slice(0, 100) : "";

  const plantoes = await prisma.plantao.findMany({
    where: {
      ...(estado ? { estado } : {}),
      ...(busca ? {
        OR: [
          { especialidade: { contains: busca, mode: "insensitive" as const } },
          { clinica: { nome: { contains: busca, mode: "insensitive" as const } } },
          { profissionalPublicador: { nome: { contains: busca, mode: "insensitive" as const } } },
        ],
      } : {}),
    },
    select: {
      id: true,
      especialidade: true,
      estado: true,
      dataInicio: true,
      dataFim: true,
      vagas: true,
      vagasPreenchidas: true,
      valorKwanzas: true,
      clinica: { select: { nome: true, cidade: true } },
      profissionalPublicador: { select: { nome: true } },
      _count: { select: { candidaturas: true } },
    },
    orderBy: { dataInicio: "desc" },
    take: 100,
  });

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 pb-10">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-gray-900">Gestão de plantões</h1>
        <span className="bg-slate-50 text-[#0B3C74] text-xs font-bold px-2.5 py-1 rounded-full">
          {plantoes.length} resultado(s)
        </span>
      </div>

      <form method="GET" className="flex gap-2 flex-wrap">
        <label className="sr-only" htmlFor="busca-plantoes">Pesquisar plantões</label>
        <input
          id="busca-plantoes"
          name="busca"
          type="search"
          defaultValue={busca}
          placeholder="Especialidade, clínica ou profissional"
          className="flex-1 min-w-48 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
        />
        <label className="sr-only" htmlFor="estado-plantoes">Filtrar por estado</label>
        <select
          id="estado-plantoes"
          name="estado"
          defaultValue={estado ?? ""}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
        >
          <option value="">Todos os estados</option>
          {estados.map((item) => <option key={item} value={item}>{labels[item]}</option>)}
        </select>
        <button type="submit" className="rounded-xl bg-[#0B3C74] px-4 py-2 text-sm font-semibold text-white">
          Filtrar
        </button>
      </form>

      <p className="text-xs text-gray-500">Mostram-se até 100 plantões recentes por pesquisa. Os valores apresentados são valores previstos, não pagamentos recebidos.</p>
      <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        {plantoes.map((plantao) => (
          <article key={plantao.id} className="rounded-2xl border border-gray-100 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-sm text-gray-900">{plantao.especialidade}</h2>
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-[#0B3C74]">
                    {labels[plantao.estado]}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-600">
                  {plantao.clinica?.nome ?? plantao.profissionalPublicador?.nome ?? "Publicador indisponível"}
                  {plantao.clinica?.cidade ? ` · ${plantao.clinica.cidade}` : ""}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {dataFormat.format(plantao.dataInicio)} – {dataFormat.format(plantao.dataFim)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-sm text-[#0B3C74]">{moneyFormat.format(plantao.valorKwanzas)}</p>
                <p className="text-xs text-gray-500">{plantao.vagasPreenchidas}/{plantao.vagas} vaga(s)</p>
              </div>
            </div>
            <div className="mt-3 border-t border-gray-100 pt-2 text-xs text-gray-500">
              {plantao._count.candidaturas} candidatura(s) · ID: {plantao.id}
            </div>
          </article>
        ))}
        {plantoes.length === 0 && (
          <p className="rounded-2xl border border-gray-100 bg-white py-12 text-center text-sm text-gray-500 lg:col-span-2">
            Nenhum plantão encontrado.
          </p>
        )}
      </div>
    </div>
  );
}
