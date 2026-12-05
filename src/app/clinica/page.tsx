import { getAuthSession } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { PlantaoCard } from "@/components/plantao-card";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, User, MapPin, BadgeCheck, ClipboardList, HeadphonesIcon, Stethoscope, Shuffle, BarChart2, DoorOpen } from "lucide-react";

function formatAOA(v: number) {
  return new Intl.NumberFormat("pt-AO").format(v) + " AOA";
}

export default async function ClinicaDashboard() {
  const session = await getAuthSession();
  if (!session || session.role !== "CLINICA") redirect("/login");

  const clinica = await prisma.clinica.findUnique({ where: { userId: session.id } });
  if (!clinica) redirect("/login");

  const plantoes = await prisma.plantao.findMany({
    where: { clinicaId: clinica.id, estado: "ABERTO" },
    select: {
      id: true, tipoProfissional: true, especialidade: true,
      dataInicio: true, dataFim: true, valorKwanzas: true,
      vagas: true, vagasPreenchidas: true, estado: true, descricao: true,
      maca: true, estetoscopio: true, tensiometro: true, termometro: true,
      computador: true, materiaisBasicos: true, nebulizador: true,
      oximetro: true, glucometro: true, desfibrilador: true,
      _count: { select: { candidaturas: true } },
    },
    orderBy: { dataInicio: "asc" },
    take: 5,
  });

  const valorVagasAbertas = plantoes.reduce((s, p) => s + p.valorKwanzas * Math.max(0, p.vagas - p.vagasPreenchidas), 0);

  const clinicaCard = {
    id: clinica.id, nome: clinica.nome, morada: clinica.morada ?? "",
    cidade: clinica.cidade ?? "", provincia: clinica.provincia,
    logo: clinica.logo ?? "", rating: clinica.rating,
    totalAvaliacoes: clinica.totalAvaliacoes, verified: clinica.verified,
  };

  const plantoesCard = plantoes.map((p) => ({
    id: p.id,
    clinica: clinicaCard,
    profissionalPublicador: null,
    tipoProfissional: p.tipoProfissional,
    especialidade: p.especialidade as never,
    dataInicio: p.dataInicio.toISOString(),
    dataFim: p.dataFim.toISOString(),
    valorKwanzas: p.valorKwanzas,
    vagas: p.vagas,
    vagasPreenchidas: p.vagasPreenchidas,
    estado: p.estado as never,
    descricao: p.descricao ?? "",
    candidatos: p._count.candidaturas,
    equipamentos: {
      maca: p.maca, estetoscopio: p.estetoscopio, tensiometro: p.tensiometro,
      termometro: p.termometro, computador: p.computador, materiaisBasicos: p.materiaisBasicos,
      nebulizador: p.nebulizador, oximetro: p.oximetro, glucometro: p.glucometro, desfibrilador: p.desfibrilador,
    },
  }));

  return (
    <div>
      {/* Header */}
      <div className="bg-gradient-to-br from-[#0B3C74] to-[#00A99D] px-5 pt-6 pb-6 lg:rounded-3xl lg:px-8">
        {/* Logo centrada no topo */}
        <div className="flex justify-center mb-4">
          <div className="bg-white rounded-xl px-4 py-2 shadow-lg shadow-black/20">
            <img
              src="/Imagens/LOGO_MED_FREELA.png"
              alt="MedFreela"
              className="object-contain h-11 w-auto"
            />
          </div>
        </div>
        <div className="flex items-center justify-between mb-1">
          <div>
            <p className="text-blue-200 text-sm">Painel da Clínica</p>
            <h1 className="text-white font-bold text-xl">{clinica.nome}</h1>
            <p className="text-blue-200 text-xs mt-0.5 flex items-center gap-1">
              <MapPin size={11} strokeWidth={1.75} />
              {clinica.cidade}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/clinica/notificacoes" className="relative w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white">
              <Bell size={18} strokeWidth={1.75} />
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-white text-[9px] font-bold flex items-center justify-center">2</span>
            </Link>
            <Link href="/clinica/conta" className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white">
              <User size={18} strokeWidth={1.75} />
            </Link>
          </div>
        </div>
        {clinica.verified && (
          <span className="inline-flex items-center gap-1 bg-[#00A99D]/30 text-green-200 text-xs font-semibold px-2.5 py-1 rounded-full mt-2">
            <BadgeCheck size={13} strokeWidth={2} /> Clínica Verificada
          </span>
        )}

        {/* Resumo mês */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="bg-white/15 rounded-xl p-3">
            <p className="text-blue-200 text-xs">Plantões abertos</p>
            <p className="text-white text-2xl font-bold mt-0.5">{plantoes.length}</p>
          </div>
          <div className="bg-white/15 rounded-xl p-3">
            <p className="text-blue-200 text-xs">Valor das vagas abertas</p>
            <p className="text-white text-2xl font-bold mt-0.5">{formatAOA(valorVagasAbertas)}</p>
          </div>
        </div>
      </div>

      {/* Publicar novo + Ver plantões */}
      <div className="px-4 pt-5 flex gap-3 lg:px-0 lg:pt-6">
        <Link
          href="/clinica/publicar"
          className="flex-1 flex items-center justify-center gap-2 bg-[#00A99D] hover:bg-[#009082] text-white font-bold py-4 rounded-2xl transition-colors"
        >
          <span className="text-xl">+</span> PUBLICAR
        </Link>
        <Link
          href="/clinica/plantoes"
          className="flex-1 flex items-center justify-center gap-2 bg-[#0B3C74] hover:bg-[#092e5a] text-white font-bold py-4 rounded-2xl transition-colors"
        >
          <ClipboardList size={18} strokeWidth={1.75} /> VER PLANTÕES
        </Link>
      </div>

      {/* Médicos + Suporte */}
      <div className="px-4 pt-3 space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 lg:px-0 lg:pt-4">
        <Link href="/clinica/analytics" className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3.5 active:opacity-80 transition-opacity">
          <BarChart2 size={18} strokeWidth={1.75} className="text-emerald-600 shrink-0" />
          <div>
            <p className="font-bold text-sm text-emerald-800">Relatórios & Analytics</p>
            <p className="text-xs text-emerald-600 mt-0.5">Taxa de preenchimento, candidaturas e especialidades →</p>
          </div>
        </Link>
        <Link href="/clinica/matching" className="flex items-center gap-3 bg-purple-50 border border-purple-200 rounded-2xl px-4 py-3.5 active:opacity-80 transition-opacity">
          <Shuffle size={18} strokeWidth={1.75} className="text-purple-600 shrink-0" />
          <div>
            <p className="font-bold text-sm text-purple-800">Matching direto</p>
            <p className="text-xs text-purple-500 mt-0.5">Convida um médico específico para o teu turno →</p>
          </div>
        </Link>
        <Link href="/clinica/medicos" className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3.5 active:opacity-80 transition-opacity">
          <Stethoscope size={18} strokeWidth={1.75} className="text-[#0B3C74] shrink-0" />
          <div>
            <p className="font-bold text-sm text-[#0B3C74]">Médicos Disponíveis</p>
            <p className="text-xs text-blue-600 mt-0.5">Pesquisa e avalia médicos registados na plataforma →</p>
          </div>
        </Link>
        <Link href="/clinica/salas" className="flex items-center gap-3 bg-teal-50 border border-teal-200 rounded-2xl px-4 py-3.5 active:opacity-80 transition-opacity">
          <DoorOpen size={18} strokeWidth={1.75} className="text-teal-700 shrink-0" />
          <div>
            <p className="font-bold text-sm text-teal-800">Salas da clínica</p>
            <p className="text-xs text-teal-700 mt-0.5">Publica espaços e acompanha reservas →</p>
          </div>
        </Link>
        <Link href="/support" className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3.5 active:opacity-80 transition-opacity">
          <HeadphonesIcon size={18} strokeWidth={1.75} className="text-gray-500 shrink-0" />
          <div>
            <p className="font-bold text-sm text-gray-700">Suporte</p>
            <p className="text-xs text-gray-500 mt-0.5">Problema com a plataforma? Abre um ticket →</p>
          </div>
        </Link>
      </div>

      {/* Plantões ativos */}
      <div className="px-4 pt-5 lg:px-0 lg:pt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Plantões Ativos</h2>
          <Link href="/clinica/plantoes" className="text-xs text-[#0B3C74] font-semibold">Ver todos</Link>
        </div>
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {plantoesCard.map((p) => (
            <PlantaoCard
              key={p.id}
              plantao={p}
              basePath="/clinica/plantoes"
              showCandidatarBtn={false}
              showCandidatos
            />
          ))}
        </div>
      </div>
    </div>
  );
}

