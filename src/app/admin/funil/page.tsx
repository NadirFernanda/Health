import { requireAdminAccess } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

const dinheiro = new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA", maximumFractionDigits: 0 });

export default async function FunilPage() {
  const auth = await requireAdminAccess("dashboard", "read");
  if (auth instanceof Response) return <p className="p-6 text-sm text-red-700">Sem permissão para consultar o funil.</p>;

  const desde = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [homeViews, vagasViews, profissionais, clinicas, verificados, plantoes, candidaturas, pagamentos] = await Promise.all([
    prisma.auditLog.count({ where: { entity: "funil", action: "page_view_home", criadoEm: { gte: desde } } }),
    prisma.auditLog.count({ where: { entity: "funil", action: "page_view_oportunidades", criadoEm: { gte: desde } } }),
    prisma.user.count({ where: { role: "MEDICO", criadoEm: { gte: desde } } }),
    prisma.user.count({ where: { role: "CLINICA", criadoEm: { gte: desde } } }),
    prisma.profissional.count({ where: { verified: true } }),
    prisma.plantao.findMany({
      where: { criadoEm: { gte: desde } },
      select: {
        id: true, clinicaId: true, especialidade: true, valorKwanzas: true,
        vagas: true, vagasPreenchidas: true, criadoEm: true,
        clinica: { select: { cidade: true, provincia: true } },
        profissionalPublicador: { select: { cidade: true, provincia: true } },
        candidaturas: { select: { criadoEm: true }, orderBy: { criadoEm: "asc" }, take: 1 },
      },
      orderBy: { criadoEm: "desc" },
      take: 1000,
    }),
    prisma.candidatura.count({ where: { criadoEm: { gte: desde } } }),
    prisma.pagamento.findMany({
      where: { estado: "CONFIRMADO", pagoEm: { gte: desde } },
      select: { valorBrutoAoa: true, comissaoAoa: true },
    }),
  ]);

  const vagas = plantoes.reduce((s, p) => s + p.vagas, 0);
  const preenchidas = plantoes.reduce((s, p) => s + p.vagasPreenchidas, 0);
  const gmv = pagamentos.reduce((s, p) => s + p.valorBrutoAoa, 0);
  const comissao = pagamentos.reduce((s, p) => s + p.comissaoAoa, 0);
  const primeiraCandidaturaHoras = plantoes.flatMap((p) =>
    p.candidaturas[0] ? [(p.candidaturas[0].criadoEm.getTime() - p.criadoEm.getTime()) / 3_600_000] : []
  );
  const tempoMedio = primeiraCandidaturaHoras.length
    ? `${Math.round(primeiraCandidaturaHoras.reduce((s, h) => s + h, 0) / primeiraCandidaturaHoras.length)} h`
    : "—";

  const porClinica = new Map<string, number>();
  const porZona = new Map<string, { anuncios: number; vagas: number; preenchidas: number }>();
  const porEspecialidade = new Map<string, number>();
  for (const p of plantoes) {
    if (p.clinicaId) porClinica.set(p.clinicaId, (porClinica.get(p.clinicaId) ?? 0) + 1);
    const zona = [p.clinica?.cidade ?? p.profissionalPublicador?.cidade, p.clinica?.provincia ?? p.profissionalPublicador?.provincia].filter(Boolean).join(", ") || "Local não indicado";
    const atual = porZona.get(zona) ?? { anuncios: 0, vagas: 0, preenchidas: 0 };
    porZona.set(zona, { anuncios: atual.anuncios + 1, vagas: atual.vagas + p.vagas, preenchidas: atual.preenchidas + p.vagasPreenchidas });
    porEspecialidade.set(p.especialidade, (porEspecialidade.get(p.especialidade) ?? 0) + 1);
  }
  const recorrentes = [...porClinica.values()].filter((total) => total >= 2).length;

  const indicadores = [
    ["Visualizações da página inicial", homeViews.toLocaleString("pt-AO")],
    ["Visualizações de oportunidades", vagasViews.toLocaleString("pt-AO")],
    ["Novos profissionais", profissionais.toLocaleString("pt-AO")],
    ["Novas clínicas", clinicas.toLocaleString("pt-AO")],
    ["Profissionais verificados (total)", verificados.toLocaleString("pt-AO")],
    ["Plantões publicados", plantoes.length.toLocaleString("pt-AO")],
    ["Candidaturas", candidaturas.toLocaleString("pt-AO")],
    ["Vagas preenchidas", `${preenchidas}/${vagas} (${vagas ? Math.round(preenchidas / vagas * 100) : 0}%)`],
    ["Tempo até primeira candidatura", tempoMedio],
    ["Clínicas com 2+ publicações", recorrentes.toLocaleString("pt-AO")],
    ["Pagamentos confirmados", pagamentos.length.toLocaleString("pt-AO")],
    ["Valor confirmado", dinheiro.format(gmv)],
    ["Comissão bruta", dinheiro.format(comissao)],
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 pb-12">
      <header>
        <h1 className="text-xl font-bold text-[#0B3C74]">Funil do negócio</h1>
        <p className="mt-1 text-sm text-gray-600">Últimos 30 dias, em todo o país. Visualizações são acessos, não pessoas únicas; podem incluir robôs.</p>
      </header>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Indicadores">
        {indicadores.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-gray-100 bg-white p-4">
            <p className="text-xl font-bold text-gray-900">{value}</p>
            <p className="mt-1 text-xs text-gray-600">{label}</p>
          </div>
        ))}
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-gray-100 bg-white p-4">
          <h2 className="font-bold text-gray-900">Procura por localização</h2>
          <p className="mt-1 text-xs text-gray-500">Plantões publicados, vagas e preenchimento no período.</p>
          <div className="mt-3 space-y-2 text-sm">
            {[...porZona.entries()].sort((a, b) => b[1].anuncios - a[1].anuncios).map(([zona, dados]) => (
              <div key={zona} className="flex justify-between gap-3 border-b border-gray-100 py-2"><span>{zona}</span><span className="text-right text-gray-600">{dados.anuncios} plantões · {dados.preenchidas}/{dados.vagas} vagas</span></div>
            ))}
            {porZona.size === 0 && <p className="text-gray-500">Sem dados neste período.</p>}
          </div>
        </section>
        <section className="rounded-2xl border border-gray-100 bg-white p-4">
          <h2 className="font-bold text-gray-900">Especialidades procuradas</h2>
          <div className="mt-3 space-y-2 text-sm">
            {[...porEspecialidade.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([especialidade, total]) => (
              <div key={especialidade} className="flex justify-between gap-3 border-b border-gray-100 py-2"><span>{especialidade}</span><span className="font-semibold">{total}</span></div>
            ))}
            {porEspecialidade.size === 0 && <p className="text-gray-500">Sem dados neste período.</p>}
          </div>
        </section>
      </div>
      <p className="text-xs text-gray-500">Comissão bruta não é lucro. Desconte taxas de pagamento, verificação, suporte, disputas e aquisição de clientes antes de decidir preços.</p>
    </div>
  );
}
