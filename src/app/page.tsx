import Link from "next/link";
import { cookies } from "next/headers";
import { verifySessionToken, getPayloadFromToken, COOKIE_NAME } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditLog } from "@/lib/audit-logger";
import InstallAppButton from "@/components/InstallAppButton";
import {
  ArrowRight, BadgeCheck, Building2, CalendarDays, Check, ChevronRight,
  ClipboardCheck, Clock3, DoorOpen, MapPin, ShieldCheck, Stethoscope,
} from "lucide-react";

async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token || !(await verifySessionToken(token))) return null;
  return getPayloadFromToken(token);
}

const dashboards: Record<string, string> = {
  ADMIN: "/admin",
  MEDICO: "/medico",
  CLINICA: "/clinica",
  PROPRIETARIO_SALA: "/consultorio",
};

const dinheiro = new Intl.NumberFormat("pt-AO");

export default async function Home() {
  const session = await getSession();
  if (!session) await createAuditLog("page_view_home", { entity: "funil" });

  const oportunidades = await prisma.plantao.findMany({
    where: { estado: "ABERTO", dataInicio: { gte: new Date() } },
    select: {
      id: true, especialidade: true, dataInicio: true, valorKwanzas: true,
      vagas: true, vagasPreenchidas: true,
      clinica: { select: { nome: true, cidade: true, provincia: true } },
      profissionalPublicador: { select: { nome: true, cidade: true, provincia: true } },
    },
    orderBy: { dataInicio: "asc" },
    take: 3,
  }).catch(() => []);

  const destaque = oportunidades[0];
  const painel = session ? dashboards[session.role] ?? "/" : null;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="MedFreela, página inicial">
            <img src="/icon-192.png" alt="" className="h-10 w-10 rounded-lg border border-slate-100 object-contain" />
            <span className="text-lg font-extrabold tracking-tight text-[#0B3C74]">MedFreela</span>
          </Link>
          <nav aria-label="Navegação principal" className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <Link href="/oportunidades" className="hover:text-[#0B3C74]">Plantões</Link>
            <a href="#como-funciona" className="hover:text-[#0B3C74]">Como funciona</a>
            <a href="#para-quem" className="hover:text-[#0B3C74]">Para quem</a>
          </nav>
          <div className="flex items-center gap-2">
            {painel ? (
              <Link href={painel} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#0B3C74] px-4 py-2 text-sm font-semibold text-white hover:bg-[#082e59]">Meu painel <ArrowRight size={16} aria-hidden="true" /></Link>
            ) : (
              <>
                <Link href="/login" className="px-2 py-2 text-sm font-semibold text-[#0B3C74] hover:underline">Entrar</Link>
                <Link href="/registar" className="hidden min-h-10 items-center rounded-xl bg-[#0B3C74] px-4 py-2 text-sm font-semibold text-white hover:bg-[#082e59] sm:inline-flex">Criar conta</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-24">
            <div>
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#0B3C74]">
                <span className="h-2 w-2 rounded-full bg-[#00A99D]" /> Saúde em toda Angola
              </p>
              <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.12] tracking-tight text-[#092d54] sm:text-5xl lg:text-[3.6rem]">
                O próximo plantão começa aqui.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 lg:text-lg">
                Um lugar para clínicas publicarem vagas e profissionais de saúde encontrarem oportunidades. Da candidatura à confirmação do serviço, cada etapa fica organizada.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href={painel ?? "/oportunidades"} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0B3C74] px-6 py-3 text-sm font-bold text-white hover:bg-[#082e59]">
                  {painel ? "Continuar no meu painel" : "Explorar plantões"} <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link href="/registar/clinica" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-[#0B3C74] hover:bg-slate-50">
                  Publicar uma vaga <ChevronRight size={17} aria-hidden="true" />
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600">
                <li className="inline-flex items-center gap-2"><Check size={16} className="text-[#008b80]" aria-hidden="true" /> Vagas em Angola</li>
                <li className="inline-flex items-center gap-2"><Check size={16} className="text-[#008b80]" aria-hidden="true" /> Credenciais analisadas</li>
                <li className="inline-flex items-center gap-2"><Check size={16} className="text-[#008b80]" aria-hidden="true" /> Acompanhamento no painel</li>
              </ul>
            </div>

            <div className="rounded-[28px] border border-slate-200 bg-[#f7f9fb] p-4 shadow-[0_24px_70px_-40px_rgba(11,60,116,0.35)] sm:p-6" aria-label="Exemplo do percurso de um plantão">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5f5] text-[#008b80]"><CalendarDays size={20} aria-hidden="true" /></span>
                    <div><p className="text-sm font-bold text-slate-900">Plantões</p><p className="text-xs text-slate-500">Oportunidades e candidaturas</p></div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Angola</span>
                </div>
                {destaque ? (
                  <div className="py-6">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#008b80]">Oportunidade disponível</p>
                    <h2 className="mt-2 text-xl font-bold text-[#0B3C74]">{destaque.especialidade}</h2>
                    <p className="mt-1 text-sm text-slate-600">{destaque.clinica?.nome ?? destaque.profissionalPublicador?.nome ?? "Publicador"}</p>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <p className="inline-flex items-center gap-2 text-sm text-slate-600"><MapPin size={16} className="text-slate-400" aria-hidden="true" /> {destaque.clinica?.cidade ?? destaque.profissionalPublicador?.cidade ?? "Local a confirmar"}, {destaque.clinica?.provincia ?? destaque.profissionalPublicador?.provincia ?? "Angola"}</p>
                      <p className="inline-flex items-center gap-2 text-sm text-slate-600"><Clock3 size={16} className="text-slate-400" aria-hidden="true" /> {destaque.dataInicio.toLocaleDateString("pt-AO", { day: "2-digit", month: "short" })}</p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="text-sm text-slate-500">Por profissional</span>
                      <strong className="text-lg text-[#0B3C74]">{dinheiro.format(destaque.valorKwanzas)} AOA</strong>
                    </div>
                  </div>
                ) : (
                  <div className="py-7">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#008b80]">Um processo mais claro</p>
                    <h2 className="mt-2 text-xl font-bold text-[#0B3C74]">Da publicação à conclusão</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600">Quando uma clínica publicar uma vaga, os profissionais poderão ver a especialidade, localização, data e valor antes de se candidatar.</p>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-5 text-center text-xs font-medium text-slate-600">
                  <span><span className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B3C74] text-white">1</span>Publicar</span>
                  <span><span className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#edf5f5] text-[#008b80]">2</span>Selecionar</span>
                  <span><span className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700">3</span>Concluir</span>
                </div>
              </div>
              <p className="mt-4 text-center text-xs text-slate-500">Informação organizada para decidir com confiança.</p>
            </div>
          </div>
        </section>

        <section id="para-quem" className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#008b80]">Para cada lado do cuidado</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#092d54] lg:text-4xl">A mesma plataforma. Caminhos claros para cada pessoa.</h2>
            <p className="mt-4 text-base leading-7 text-slate-600">Escolha o seu perfil e veja apenas as ferramentas de que precisa.</p>
          </div>
          <div className="mt-9 grid gap-4 lg:grid-cols-3">
            {[
              { icon: Stethoscope, title: "Profissionais de saúde", text: "Encontre plantões por especialidade e localização, candidate-se e acompanhe a sua agenda.", href: "/registar/profissional", action: "Criar perfil profissional" },
              { icon: Building2, title: "Clínicas", text: "Publique vagas, analise candidaturas e acompanhe a contratação até à conclusão do plantão.", href: "/registar/clinica", action: "Registar clínica" },
              { icon: DoorOpen, title: "Consultórios", text: "Disponibilize salas e horários para profissionais que procuram espaços clínicos.", href: "/registar/consultorio", action: "Registar consultório" },
            ].map((item) => (
              <article key={item.title} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 hover:border-slate-300">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-[#0B3C74]"><item.icon size={22} aria-hidden="true" /></span>
                <h3 className="mt-5 text-lg font-bold text-[#0B3C74]">{item.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-7 text-slate-600">{item.text}</p>
                <Link href={item.href} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#0B3C74] hover:underline">{item.action} <ArrowRight size={16} aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-slate-200 bg-[#f8fafc]">
          <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#008b80]">Veja antes de se registar</p><h2 className="mt-3 text-3xl font-bold text-[#092d54]">Plantões disponíveis</h2></div>
              <Link href="/oportunidades" className="inline-flex items-center gap-2 text-sm font-bold text-[#0B3C74] hover:underline">Ver todas as oportunidades <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
            {oportunidades.length > 0 ? (
              <div className="mt-8 grid gap-4 lg:grid-cols-3">
                {oportunidades.map((plantao) => (
                  <article key={plantao.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#008b80]">{Math.max(0, plantao.vagas - plantao.vagasPreenchidas)} vaga(s) livre(s)</p>
                    <h3 className="mt-3 text-lg font-bold text-[#0B3C74]">{plantao.especialidade}</h3>
                    <p className="mt-1 text-sm text-slate-600">{plantao.clinica?.nome ?? plantao.profissionalPublicador?.nome ?? "Publicador"}</p>
                    <p className="mt-4 flex items-center gap-2 text-sm text-slate-500"><MapPin size={15} aria-hidden="true" /> {plantao.clinica?.cidade ?? plantao.profissionalPublicador?.cidade ?? "Local a confirmar"}, {plantao.clinica?.provincia ?? plantao.profissionalPublicador?.provincia ?? "Angola"}</p>
                    <p className="mt-2 flex items-center gap-2 text-sm text-slate-500"><CalendarDays size={15} aria-hidden="true" /> {plantao.dataInicio.toLocaleDateString("pt-AO", { day: "2-digit", month: "long", year: "numeric" })}</p>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><strong className="text-[#0B3C74]">{dinheiro.format(plantao.valorKwanzas)} AOA</strong><span className="text-xs text-slate-500">por vaga</span></div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"><p className="font-semibold text-slate-800">Ainda não há plantões abertos.</p><p className="mt-2 text-sm text-slate-600">Novas oportunidades aparecerão aqui à medida que forem publicadas e confirmadas.</p></div>
            )}
          </div>
        </section>

        <section id="como-funciona" className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20">
          <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#008b80]">Como funciona</p><h2 className="mt-3 text-3xl font-bold text-[#092d54]">Passos simples, do início ao fim.</h2></div>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              { icon: ClipboardCheck, number: "01", title: "Publique ou procure", text: "A clínica informa os detalhes do plantão. O profissional encontra vagas por área e província." },
              { icon: ShieldCheck, number: "02", title: "Analise e confirme", text: "A equipa analisa as credenciais. As partes revêem a candidatura e o contrato antes de avançar." },
              { icon: BadgeCheck, number: "03", title: "Acompanhe tudo", text: "Plantão, conclusão e estado do pagamento ficam visíveis nos painéis. Transferências são confirmadas manualmente." },
            ].map((item) => (
              <div key={item.number} className="border-t-2 border-[#0B3C74] pt-5">
                <div className="flex items-center justify-between"><item.icon size={22} className="text-[#0B3C74]" aria-hidden="true" /><span className="text-sm font-bold text-slate-400">{item.number}</span></div>
                <h3 className="mt-5 text-lg font-bold text-[#0B3C74]">{item.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-slate-200 bg-[#f8fafc]">
          <div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 py-12 md:flex-row md:items-center md:justify-between lg:px-8">
            <div className="max-w-xl"><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#008b80]">MedFreela no seu dispositivo</p><h2 className="mt-2 text-2xl font-bold text-[#092d54]">Aceda como uma aplicação.</h2><p className="mt-2 text-sm leading-6 text-slate-600">Instale no ecrã inicial para abrir mais depressa. Plantões e pagamentos continuam a exigir internet para apresentar dados atualizados.</p></div>
            <InstallAppButton />
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-9 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p><span className="font-bold text-[#0B3C74]">MedFreela</span> · Saúde conectada em Angola</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2"><Link href="/legal/privacidade" className="hover:text-[#0B3C74]">Privacidade</Link><Link href="/legal/termos" className="hover:text-[#0B3C74]">Termos</Link><Link href="/support" className="hover:text-[#0B3C74]">Suporte</Link></div>
        </div>
      </footer>
    </div>
  );
}
