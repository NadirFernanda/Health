import Link from "next/link";
import { cookies } from "next/headers";
import { verifySessionToken, getPayloadFromToken, COOKIE_NAME } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditLog } from "@/lib/audit-logger";
import {
  Stethoscope, Building2, BadgeCheck, Banknote, BedDouble, ChevronRight, LogOut, DoorOpen,
} from "lucide-react";

async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  if (!(await verifySessionToken(token))) return null;
  return getPayloadFromToken(token);
}

export default async function Home() {
  const session = await getSession();
  if (!session) await createAuditLog("page_view_home", { entity: "funil" });
  const oportunidades = await prisma.plantao.findMany({
    where: { estado: "ABERTO", dataInicio: { gte: new Date() } },
    select: {
      id: true, especialidade: true, dataInicio: true, valorKwanzas: true,
      clinica: { select: { nome: true, cidade: true, provincia: true } },
      profissionalPublicador: { select: { nome: true, cidade: true, provincia: true } },
    },
    orderBy: { dataInicio: "asc" },
    take: 3,
  }).catch(() => []);

  const dashboards: Record<string, string> = {
    ADMIN: "/admin",
    MEDICO: "/medico",
    CLINICA: "/clinica",
    PROPRIETARIO_SALA: "/consultorio",
  };

  const roleLabels: Record<string, string> = {
    ADMIN: "Administrador",
    MEDICO: "Médico",
    CLINICA: "Clínica",
    PROPRIETARIO_SALA: "Proprietário de Consultório",
  };

  return (
    <div className="min-h-screen flex flex-col bg-white lg:mx-auto lg:my-8 lg:min-h-0 lg:max-w-6xl lg:overflow-hidden lg:rounded-3xl lg:shadow-sm">
      {/* Hero */}
      <div className="bg-gradient-to-br from-[#0B3C74] to-[#00A99D] px-6 pt-14 pb-10 flex flex-col items-center text-center lg:pt-16 lg:pb-14">
        <div className="bg-white rounded-2xl px-6 py-4 shadow-2xl shadow-black/25 mb-4">
          <img
            src="/Imagens/LOGO_MED_FREELA.png"
            alt="MedFreela"
            className="object-contain h-20 w-auto"
          />
        </div>
        <h1 className="max-w-2xl text-2xl font-bold text-white lg:text-4xl">Plantões de saúde e profissionais verificados em Angola</h1>
        <p className="text-blue-100 text-sm leading-6 max-w-xs lg:max-w-xl lg:text-base">
          Clínicas publicam vagas, profissionais encontram trabalho e ambos acompanham cada etapa até ao pagamento.
        </p>
      </div>

      {/* Como funciona */}
      <section className="bg-white border-b border-gray-100 px-6 py-5 text-center">
        <h2 className="text-sm font-semibold text-[#0B3C74]">Do anúncio ao pagamento, num só lugar</h2>
        <p className="text-xs text-gray-500 mt-1 leading-5">
          Clínicas publicam turnos, profissionais candidatam-se e a plataforma organiza a seleção e o pagamento.
        </p>
      </section>

      {!session && (
        <section className="border-b border-gray-100 bg-white px-6 py-6 lg:px-10" aria-labelledby="oportunidades-recentes">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="oportunidades-recentes" className="text-lg font-bold text-[#0B3C74]">Plantões disponíveis</h2>
              <p className="text-sm text-gray-600">Consulte oportunidades antes de criar a sua conta.</p>
            </div>
            <Link href="/oportunidades" className="text-sm font-semibold text-[#0B3C74] underline">Ver todos</Link>
          </div>
          {oportunidades.length > 0 ? (
            <div className="mt-4 grid gap-3 lg:grid-cols-3">
              {oportunidades.map((plantao) => (
                <Link key={plantao.id} href="/oportunidades" className="rounded-2xl border border-gray-200 bg-gray-50 p-4 hover:border-[#00A99D]">
                  <p className="font-bold text-gray-900">{plantao.especialidade}</p>
                  <p className="mt-1 text-sm text-gray-600">{plantao.clinica?.nome ?? plantao.profissionalPublicador?.nome ?? "Publicador verificado"}</p>
                  <p className="mt-2 text-xs text-gray-600">{plantao.dataInicio.toLocaleDateString("pt-AO", { day: "2-digit", month: "short" })} · {plantao.clinica?.cidade ?? plantao.profissionalPublicador?.cidade ?? "Local a confirmar"}, {plantao.clinica?.provincia ?? plantao.profissionalPublicador?.provincia ?? "Angola"}</p>
                  <p className="mt-2 text-sm font-bold text-[#0B3C74]">{plantao.valorKwanzas.toLocaleString("pt-AO")} AOA por vaga</p>
                </Link>
              ))}
            </div>
          ) : <p className="mt-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">Ainda não há plantões abertos. Crie uma conta para acompanhar novas vagas.</p>}
        </section>
      )}

      {/* Conteúdo principal */}
      <div className="flex-1 px-6 py-8 flex flex-col gap-4 lg:px-10 lg:py-10">

        <div className={session ? "space-y-4 lg:max-w-xl lg:mx-auto lg:w-full" : "space-y-4 lg:grid lg:grid-cols-3 lg:gap-4 lg:space-y-0"}>
        {session ? (
          /* ── Utilizador já autenticado ── */
          <>
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">
              <p className="text-sm text-gray-500 mb-1">Sessão activa como</p>
              <p className="font-bold text-gray-900 text-base">{session.sub}</p>
              <p className="text-xs text-[#0B3C74] font-semibold mt-0.5">{roleLabels[session.role] ?? session.role}</p>
            </div>

            <Link
              href={dashboards[session.role] ?? "/"}
              className="block bg-[#0B3C74] hover:bg-[#00A99D] text-white rounded-2xl p-5 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                  <ChevronRight size={24} strokeWidth={1.75} className="text-white" />
                </div>
                <div>
                  <p className="font-bold text-base">Ir para o meu painel</p>
                  <p className="text-blue-200 text-sm mt-0.5">Continuar como {roleLabels[session.role] ?? session.role}</p>
                </div>
                <ChevronRight size={20} strokeWidth={1.75} className="ml-auto text-blue-200" />
              </div>
            </Link>

            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 bg-white border-2 border-gray-200 text-gray-600 hover:border-red-300 hover:text-red-600 rounded-2xl p-4 transition-colors font-semibold text-sm"
              >
                <LogOut size={16} strokeWidth={2} />
                Sair e trocar de conta
              </button>
            </form>
          </>
        ) : (
          /* ── Sem sessão — escolher papel ── */
          <>
            <p className="text-center text-gray-500 text-sm mb-2 lg:col-span-3">Escolha como quer participar</p>

            <Link
              href="/medico"
              className="block bg-[#0B3C74] hover:bg-[#00A99D] text-white rounded-2xl p-5 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                  <Stethoscope size={24} strokeWidth={1.75} className="text-white" />
                </div>
                <div>
                  <p className="font-bold text-base">Sou Profissional de Saúde</p>
                  <p className="text-blue-200 text-sm mt-0.5">Médico, enfermeiro ou técnico — encontre turnos e receba em segurança</p>
                </div>
                <ChevronRight size={20} strokeWidth={1.75} className="ml-auto text-blue-200" />
              </div>
            </Link>

            <Link
              href="/clinica"
              className="block bg-white border-2 border-[#0B3C74] text-[#0B3C74] rounded-2xl p-5 transition-colors hover:bg-blue-50"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">
                  <Building2 size={24} strokeWidth={1.75} className="text-[#0B3C74]" />
                </div>
                <div>
                  <p className="font-bold text-base text-gray-900">Sou Clínica</p>
                  <p className="text-gray-500 text-sm mt-0.5">Publique turnos e contrate profissionais verificados</p>
                </div>
                <ChevronRight size={20} strokeWidth={1.75} className="ml-auto text-[#0B3C74]" />
              </div>
            </Link>

            <Link
              href="/consultorio"
              className="block bg-white border-2 border-[#00A99D] text-[#00A99D] rounded-2xl p-5 transition-colors hover:bg-teal-50"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center shrink-0">
                  <DoorOpen size={24} strokeWidth={1.75} className="text-[#00A99D]" />
                </div>
                <div>
                  <p className="font-bold text-base text-gray-900">Sou Proprietário de Consultório</p>
                  <p className="text-gray-500 text-sm mt-0.5">Publique horas vagas e alugue salas por hora</p>
                </div>
                <ChevronRight size={20} strokeWidth={1.75} className="ml-auto text-[#00A99D]" />
              </div>
            </Link>
          </>
        )}
        </div>

        {/* Diferenciais */}
        <div className="mt-4 space-y-3 lg:grid lg:grid-cols-3 lg:gap-4 lg:space-y-0">
          {[
            { icon: BadgeCheck, title: "Verificação de profissionais", desc: "Documentos profissionais submetidos para análise da equipa" },
            { icon: Banknote, title: "Acompanhamento do pagamento", desc: "Consulte o estado da confirmação no seu painel" },
            { icon: BedDouble, title: "Equipamentos declarados", desc: "Saiba exatamente o que há na sala antes de aceitar" },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3 bg-gray-50 rounded-xl p-3">
              <item.icon size={20} strokeWidth={1.75} className="text-[#0B3C74] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-gray-800">{item.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          Criada para profissionais e instituições de saúde em Angola
        </p>

        <div className="flex justify-center gap-4 text-xs text-gray-400 mt-1">
          <Link href="/legal/privacidade" className="hover:text-[#0B3C74] transition-colors">Privacidade</Link>
          <span>·</span>
          <Link href="/legal/termos" className="hover:text-[#0B3C74] transition-colors">Termos de Serviço</Link>
        </div>

        <Link href="/admin" className="block text-center text-xs text-gray-300 hover:text-gray-400 mt-2 pb-2 transition-colors">
          Acesso Administrador
        </Link>
      </div>
    </div>
  );
}
