import Link from "next/link";
import { requireAdminAccess } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

const dinheiro = new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA", maximumFractionDigits: 0 });

export default async function ReconciliacaoPage() {
  const auth = await requireAdminAccess("financeiro", "read");
  if (auth instanceof Response) return <p className="p-6 text-sm text-red-700">Sem permissão para consultar a reconciliação.</p>;

  const plantoes = await prisma.plantao.findMany({
    where: { pagamentoPorVaga: true, estado: { in: ["CONCLUIDO", "CANCELADO"] } },
    select: {
      id: true, especialidade: true, estado: true, vagas: true, vagasPreenchidas: true,
      clinica: { select: { nome: true } },
      pagamentos: {
        where: { tipo: "TURNO", estado: "CONFIRMADO", candidaturaId: null },
        select: { id: true, valorBrutoAoa: true, pagoEm: true },
      },
      repasses: { select: { valorBrutoAoa: true, valorLiquidoAoa: true, liberadoEm: true } },
    },
    orderBy: { dataFim: "desc" },
    take: 200,
  });

  const pendencias = plantoes.flatMap((plantao) => {
    const pagamento = plantao.pagamentos[0];
    if (!pagamento) return [];
    const alocado = plantao.repasses.reduce((s, repasse) => s + repasse.valorBrutoAoa, 0);
    const porAlocar = Math.max(0, pagamento.valorBrutoAoa - alocado);
    const repassesPorLiberar = plantao.repasses.filter((repasse) => !repasse.liberadoEm).length;
    if (porAlocar === 0 && repassesPorLiberar === 0) return [];
    return [{ plantao, pagamento, porAlocar, repassesPorLiberar }];
  });

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 pb-12">
      <header>
        <h1 className="text-xl font-bold text-[#0B3C74]">Reconciliação de plantões</h1>
        <p className="mt-1 text-sm text-gray-600">Plantões concluídos ou cancelados com valor confirmado ainda não alocado ou parcelas por libertar.</p>
      </header>
      <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">A plataforma não executa reembolsos bancários automáticos. Confirme no extrato, avalie disputas e registe a devolução por processo financeiro antes de encerrar cada caso.</p>
      {pendencias.length === 0 ? <p className="rounded-xl bg-white p-6 text-sm text-gray-600">Sem pendências nos últimos 200 plantões concluídos ou cancelados.</p> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {pendencias.map(({ plantao, pagamento, porAlocar, repassesPorLiberar }) => (
            <article key={plantao.id} className="rounded-2xl border border-gray-100 bg-white p-4">
              <h2 className="font-bold text-gray-900">{plantao.especialidade}</h2>
              <p className="mt-1 text-xs text-gray-600">{plantao.clinica?.nome ?? "Clínica"} · {plantao.estado} · {plantao.vagasPreenchidas}/{plantao.vagas} vagas</p>
              <p className="mt-3 text-sm">Pagamento confirmado: <strong>{dinheiro.format(pagamento.valorBrutoAoa)}</strong></p>
              <p className="text-sm">Valor por alocar: <strong>{dinheiro.format(porAlocar)}</strong></p>
              <p className="text-sm">Parcelas por libertar: <strong>{repassesPorLiberar}</strong></p>
              <div className="mt-4 flex gap-4 text-sm font-semibold text-[#0B3C74]">
                <Link href={`/admin/plantoes?busca=${encodeURIComponent(plantao.id)}`} className="underline">Ver plantão</Link>
                <Link href="/admin/pagamentos" className="underline">Ver pagamentos</Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
